import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { serverFirebaseConfig as firebaseConfig } from './server/firebaseConfig';
import { APP_CONFIG } from './src/config/app';
import { getSeoForPath, PUBLIC_INDEXABLE_ROUTES } from './src/config/seo';
import { isValidCardId, generateCardId } from './src/lib/ids';
import { validateAndSanitizeCard, sanitizePlainText } from './src/lib/sanitize';
import { detectDeviceType, detectTrafficSource, isBotUserAgent } from './src/lib/bot';
import { checkIsSuperAdmin, verifyFirebaseBearerToken } from './server/authVerify';
import { renderCardOgPng } from './server/ogImage';
import {
  appendAuditEntry,
  checkRateLimit,
  getAllTelemetrySnapshot,
  getCardTelemetry,
  getTelemetryBatch,
  hashIp,
  recordCardCreatedMetric,
  recordCardOpen,
  recordCardReport,
  recordCardSentMetric,
  setCardHiddenFlag,
} from './server/telemetryStore';
import type { CardRecord, ParticleKind, SentChannel } from './src/types/card';

function fromFirestoreValue(v: Record<string, unknown> | undefined): unknown {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('mapValue' in v) {
    const fields = ((v.mapValue as Record<string, unknown>)?.fields || {}) as Record<
      string,
      Record<string, unknown>
    >;
    const obj: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(fields)) {
      obj[k] = fromFirestoreValue(val);
    }
    return obj;
  }
  return null;
}

async function fetchPublicCardFromFirestoreRest(cardId: string): Promise<CardRecord | null> {
  if (!isValidCardId(cardId)) return null;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/${APP_CONFIG.collections.cards}/${encodeURIComponent(
      cardId
    )}?key=${firebaseConfig.apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const doc = (await res.json()) as { fields?: Record<string, Record<string, unknown>> };
    if (!doc.fields) return null;

    const parsed: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(doc.fields)) {
      parsed[k] = fromFirestoreValue(val);
    }

    const flags = (parsed.flags || {}) as { reported?: boolean; hidden?: boolean };
    const status = String(parsed.status || 'ready');
    const telemetry = getCardTelemetry(cardId);
    const hidden = Boolean(flags.hidden) || Boolean(telemetry?.hidden);
    if (status !== 'ready' || hidden) return null;

    return {
      id: cardId,
      ownerUid: String(parsed.ownerUid || ''),
      ownerName: String(parsed.ownerName || ''),
      templateId: String(parsed.templateId || 'xmas-friend'),
      occasion: (parsed.occasion as CardRecord['occasion']) || 'friend',
      toName: String(parsed.toName || ''),
      fromName: String(parsed.fromName || ''),
      message: String(parsed.message || ''),
      customTitle: parsed.customTitle ? String(parsed.customTitle) : undefined,
      customParticles: parsed.customParticles ? (String(parsed.customParticles) as ParticleKind) : undefined,
      customPaletteKey: parsed.customPaletteKey ? String(parsed.customPaletteKey) : undefined,
      locale: (parsed.locale as CardRecord['locale']) || 'en',
      status: 'ready',
      sentVia: (parsed.sentVia as SentChannel | null) || telemetry?.sentVia || null,
      sentAt: (parsed.sentAt as string | null) || telemetry?.sentAt || null,
      createdAt: String(parsed.createdAt || new Date().toISOString()),
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      viewCount: Math.max(Number(parsed.viewCount || 0), telemetry?.viewCount || 0),
      firstViewedAt: (parsed.firstViewedAt as string | null) || telemetry?.firstViewedAt || null,
      lastViewedAt: (parsed.lastViewedAt as string | null) || telemetry?.lastViewedAt || null,
      flags: {
        reported: Boolean(flags.reported) || Boolean(telemetry?.reported),
        hidden: false,
      },
    };
  } catch {
    return null;
  }
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '64kb' }));

  const isProd = process.env.NODE_ENV === 'production';

  // --- API Routes ---

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, featureCardGifts: APP_CONFIG.featureCardGifts });
  });

  // Check current user and superadmin role
  app.get('/api/auth/me', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ ok: false, isAdmin: false });
      return;
    }
    const isAdmin = await checkIsSuperAdmin(user);
    res.json({ ok: true, uid: user.uid, isAdmin });
  });

  // Validate, sanitize, rate-limit, and generate public cardId
  app.post('/api/cards/validate', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user || !user.emailVerified) {
      res.status(401).json({ ok: false, error: 'Please sign in with a verified Google account.' });
      return;
    }

    const mode = req.body?.mode === 'update' ? 'update' : 'create';
    if (mode === 'create') {
      const okDay = checkRateLimit(`create_day:${user.uid}`, APP_CONFIG.rateLimits.cardsPerDay, 24 * 3600 * 1000);
      const okWeek = checkRateLimit(
        `create_week:${user.uid}`,
        APP_CONFIG.rateLimits.cardsPerWeek,
        7 * 24 * 3600 * 1000
      );
      if (!okDay || !okWeek) {
        res.status(429).json({
          ok: false,
          error: 'You have reached the card creation limit for now. Please try again later.',
        });
        return;
      }
    }

    const result = validateAndSanitizeCard({
      templateId: String(req.body?.templateId || ''),
      toName: String(req.body?.toName || ''),
      fromName: String(req.body?.fromName || ''),
      message: String(req.body?.message || ''),
      customTitle: req.body?.customTitle ? String(req.body.customTitle) : undefined,
      customParticles: req.body?.customParticles ? String(req.body.customParticles) : undefined,
      customPaletteKey: req.body?.customPaletteKey ? String(req.body.customPaletteKey) : undefined,
      locale: String(req.body?.locale || 'en'),
      isVerifiedUser: user.emailVerified,
    });

    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }

    const cardId = mode === 'create' ? generateCardId() : undefined;
    res.json({ ok: true, cardId, sanitized: result.sanitized });
  });

  app.post('/api/cards/created', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }
    const cardId = String(req.body?.cardId || '');
    if (!isValidCardId(cardId)) {
      res.status(400).json({ ok: false });
      return;
    }
    recordCardCreatedMetric({
      cardId,
      templateId: sanitizePlainText(String(req.body?.templateId || ''), 40),
      occasion: sanitizePlainText(String(req.body?.occasion || 'friend'), 20),
      ownerUid: user.uid,
      ownerName: sanitizePlainText(String(req.body?.ownerName || user.name), 80),
      ownerEmail: sanitizePlainText(String(req.body?.ownerEmail || user.email), 160),
    });
    res.json({ ok: true });
  });

  app.post('/api/cards/:cardId/sent', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }
    const { cardId } = req.params;
    const channel = req.body?.channel;
    if (!isValidCardId(cardId) || (channel !== 'whatsapp' && channel !== 'email' && channel !== 'copied')) {
      res.status(400).json({ ok: false });
      return;
    }
    recordCardSentMetric(cardId, channel);
    res.json({ ok: true });
  });

  app.get('/api/cards/telemetry', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ ok: false });
      return;
    }
    const rawIds = String(req.query.ids || '')
      .split(',')
      .map((s) => s.trim())
      .filter(isValidCardId)
      .slice(0, 100);
    res.json({ ok: true, telemetry: getTelemetryBatch(rawIds) });
  });

  // Public card fetch (never exposes private cards if hidden or deleted)
  app.get('/api/cards/:cardId/public', async (req, res) => {
    const { cardId } = req.params;
    if (!isValidCardId(cardId)) {
      res.status(404).json({ ok: false });
      return;
    }
    const card = await fetchPublicCardFromFirestoreRest(cardId);
    if (!card) {
      res.status(404).json({ ok: false });
      return;
    }
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.json({ ok: true, card });
  });

  // Public card envelope open tracking (bot-filtered & rate-limited, no IP stored)
  app.post('/api/cards/:cardId/open', async (req, res) => {
    const { cardId } = req.params;
    if (!isValidCardId(cardId)) {
      res.status(404).json({ ok: false });
      return;
    }

    const ua = req.headers['user-agent'];
    if (isBotUserAgent(ua)) {
      res.json({ ok: true, ignored: 'bot' });
      return;
    }

    const ipHash = hashIp(getClientIp(req));
    const allowed = checkRateLimit(
      `open:${cardId}:${ipHash}`,
      APP_CONFIG.rateLimits.opensPerCardPerHour,
      3600 * 1000
    );
    if (!allowed) {
      res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
      return;
    }

    const countryHeader = req.headers['x-appengine-country'] || req.headers['cf-ipcountry'] || 'unknown';
    const country = sanitizePlainText(String(countryHeader), 12) || 'unknown';
    const device = detectDeviceType(ua);
    const source = detectTrafficSource(ua, req.headers.referer);
    const isOwner = Boolean(req.body?.isOwner);

    const telemetry = recordCardOpen({
      cardId,
      country,
      device,
      source,
      isOwner,
    });
    res.json({ ok: true, viewCount: telemetry.viewCount });
  });

  // Report abuse on public card
  app.post('/api/cards/:cardId/report', async (req, res) => {
    const { cardId } = req.params;
    if (!isValidCardId(cardId)) {
      res.status(404).json({ ok: false });
      return;
    }
    const ipHash = hashIp(getClientIp(req));
    if (!checkRateLimit(`report:${cardId}:${ipHash}`, 3, 3600 * 1000)) {
      res.status(429).json({ ok: false });
      return;
    }
    const reason = sanitizePlainText(String(req.body?.reason || 'Reported by recipient'), 240);
    recordCardReport(cardId, reason);
    res.json({ ok: true });
  });

  // Per-card 1200x630 PNG OG preview image (never reveals private message)
  app.get('/api/og/:cardId.png', async (req, res) => {
    const rawId = req.params.cardId.replace(/\.png$/i, '');
    const card = await fetchPublicCardFromFirestoreRest(rawId);
    const png = renderCardOgPng({
      cardId: rawId,
      templateId: card?.templateId || 'xmas-friend',
      toName: card?.toName || 'You',
      fromName: card?.fromName || 'Agaseke Wishes',
      customTitle: card?.customTitle,
      customPaletteKey: card?.customPaletteKey,
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(png);
  });

  // --- Super Admin API Routes (return 404 to everyone except superadmins) ---
  async function requireSuperAdmin(req: express.Request, res: express.Response) {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    const isAdmin = await checkIsSuperAdmin(user);
    if (!user || !isAdmin) {
      res.status(404).json({ error: 'Not found' });
      return null;
    }
    return user;
  }

  app.get('/api/admin/overview', async (req, res) => {
    const admin = await requireSuperAdmin(req, res);
    if (!admin) return;
    res.json({ ok: true, ...getAllTelemetrySnapshot() });
  });

  app.post('/api/admin/cards/:cardId/moderate', async (req, res) => {
    const admin = await requireSuperAdmin(req, res);
    if (!admin) return;
    const { cardId } = req.params;
    if (!isValidCardId(cardId)) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const action = req.body?.action;
    const reason = sanitizePlainText(String(req.body?.reason || 'Admin action'), 240);

    if (action === 'hide_card') {
      setCardHiddenFlag(cardId, true);
      const entry = appendAuditEntry({
        adminUid: admin.uid,
        adminEmail: admin.email,
        cardId,
        action: 'hide_card',
        reason,
      });
      res.json({ ok: true, audit: entry });
      return;
    }

    if (action === 'unhide_card') {
      setCardHiddenFlag(cardId, false);
      const entry = appendAuditEntry({
        adminUid: admin.uid,
        adminEmail: admin.email,
        cardId,
        action: 'unhide_card',
        reason,
      });
      res.json({ ok: true, audit: entry });
      return;
    }

    if (action === 'reveal_message') {
      const telemetry = getCardTelemetry(cardId);
      if (!telemetry?.reported && !telemetry?.hidden && !req.body?.forceFlagged) {
        res.status(403).json({ error: 'Message reveal is restricted to reported or hidden cards.' });
        return;
      }
      const entry = appendAuditEntry({
        adminUid: admin.uid,
        adminEmail: admin.email,
        cardId,
        action: 'reveal_message',
        reason,
      });
      res.json({ ok: true, audit: entry });
      return;
    }

    if (action === 'delete_card') {
      setCardHiddenFlag(cardId, true);
      const entry = appendAuditEntry({
        adminUid: admin.uid,
        adminEmail: admin.email,
        cardId,
        action: 'delete_card',
        reason,
      });
      res.json({ ok: true, audit: entry });
      return;
    }

    res.status(400).json({ error: 'Unknown admin action' });
  });

  // --- Vite / Static HTML Serving + Dynamic Public Card OG Tag Injection ---

  function resolveOrigin(req: express.Request): string {
    const envOrigin =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : '';
    return envOrigin || `${req.protocol}://${req.get('host')}`;
  }

  app.get('/robots.txt', (req, res) => {
    const origin = resolveOrigin(req);
    res
      .type('text/plain')
      .send(
        `User-agent: *\nAllow: /\nAllow: /new\nAllow: /privacy\nDisallow: /c/\nDisallow: /my-cards\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`
      );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveOrigin(req);
    const urls = PUBLIC_INDEXABLE_ROUTES.map((route) => {
      const priority = route.canonicalPath === '/' ? '1.0' : route.canonicalPath === '/new' ? '0.9' : '0.4';
      const changefreq = route.canonicalPath === '/privacy' ? 'monthly' : 'weekly';
      return `  <url>\n    <loc>${escapeHtmlAttr(`${origin}${route.canonicalPath}`)}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    }).join('\n');
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  let vite: Awaited<ReturnType<typeof createViteServer>> | null = null;
  if (!isProd) {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(process.cwd(), 'dist'), { index: false }));
  }

  app.get('*', async (req, res, next) => {
    try {
      const url = req.originalUrl;
      const cleanPath = url.split('?')[0];
      const templatePath = isProd
        ? path.resolve(process.cwd(), 'dist/index.html')
        : path.resolve(process.cwd(), 'index.html');

      let html = fs.readFileSync(templatePath, 'utf8');
      if (vite) {
        html = await vite.transformIndexHtml(url, html);
      }

      const origin = resolveOrigin(req);

      // Dynamic OG + noindex injection for public card routes (/c/:cardId)
      const cardMatch = cleanPath.match(/^\/c\/([A-Za-z0-9]+)$/);
      if (cardMatch) {
        const cardId = cardMatch[1];
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        const card = await fetchPublicCardFromFirestoreRest(cardId);

        if (!card) {
          res.status(404);
          html = html
            .replace(/<meta\s+name="robots"[^>]*>/i, `<meta name="robots" content="noindex, nofollow" />`);
        } else {
          const ogTitle = escapeHtmlAttr(`A card for ${card.toName}`);
          const ogDesc = escapeHtmlAttr(`${card.fromName} sent you a festive card. Tap to open it.`);
          const ogImg = escapeHtmlAttr(`${origin}/api/og/${encodeURIComponent(card.id)}.png`);
          const ogUrl = escapeHtmlAttr(`${origin}/c/${encodeURIComponent(card.id)}`);

          html = html
            .replace(/<title>.*?<\/title>/i, `<title>${ogTitle} — Agaseke Wishes</title>`)
            .replace(
              /<meta\s+name="description"[^>]*>/i,
              `<meta name="description" content="${ogDesc}" />`
            )
            .replace(/<meta\s+name="robots"[^>]*>/i, `<meta name="robots" content="noindex, nofollow" />`)
            .replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${ogUrl}" />`)
            .replace(
              /<meta\s+property="og:title"[^>]*>/i,
              `<meta property="og:title" content="${ogTitle}" />`
            )
            .replace(
              /<meta\s+property="og:description"[^>]*>/i,
              `<meta property="og:description" content="${ogDesc}" />`
            )
            .replace(
              /<meta\s+property="og:url"[^>]*>/i,
              `<meta property="og:url" content="${ogUrl}" />`
            )
            .replace(
              /<meta\s+property="og:image"[^>]*>/i,
              `<meta property="og:image" content="${ogImg}" />`
            )
            .replace(
              /<meta\s+name="twitter:title"[^>]*>/i,
              `<meta name="twitter:title" content="${ogTitle}" />`
            )
            .replace(
              /<meta\s+name="twitter:description"[^>]*>/i,
              `<meta name="twitter:description" content="${ogDesc}" />`
            )
            .replace(
              /<meta\s+name="twitter:image"[^>]*>/i,
              `<meta name="twitter:image" content="${ogImg}" />`
            );
        }
      } else {
        const searchPart = url.includes('?') ? url.slice(url.indexOf('?')) : '';
        const seo = getSeoForPath(cleanPath, searchPart);
        if (seo.isNotFound) {
          res.status(404);
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        }
        const pageTitle = escapeHtmlAttr(seo.title);
        const pageDesc = escapeHtmlAttr(seo.description);
        const pageUrl = escapeHtmlAttr(`${origin}${seo.canonicalPath}`);
        const defaultOgImg = escapeHtmlAttr(`${origin}/og-cover.png`);

        html = html
          .replace(/<title>.*?<\/title>/i, `<title>${pageTitle}</title>`)
          .replace(
            /<meta\s+name="description"[^>]*>/i,
            `<meta name="description" content="${pageDesc}" />`
          )
          .replace(
            /<meta\s+name="robots"[^>]*>/i,
            `<meta name="robots" content="${seo.robots}" />`
          )
          .replace(
            /<link\s+rel="canonical"[^>]*>/i,
            `<link rel="canonical" href="${pageUrl}" />`
          )
          .replace(
            /<meta\s+property="og:title"[^>]*>/i,
            `<meta property="og:title" content="${pageTitle}" />`
          )
          .replace(
            /<meta\s+property="og:description"[^>]*>/i,
            `<meta property="og:description" content="${pageDesc}" />`
          )
          .replace(
            /<meta\s+property="og:url"[^>]*>/i,
            `<meta property="og:url" content="${pageUrl}" />`
          )
          .replace(
            /<meta\s+property="og:image"[^>]*>/i,
            `<meta property="og:image" content="${defaultOgImg}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"[^>]*>/i,
            `<meta name="twitter:title" content="${pageTitle}" />`
          )
          .replace(
            /<meta\s+name="twitter:description"[^>]*>/i,
            `<meta name="twitter:description" content="${pageDesc}" />`
          )
          .replace(
            /<meta\s+name="twitter:image"[^>]*>/i,
            `<meta name="twitter:image" content="${defaultOgImg}" />`
          );
      }

      res.status(res.statusCode || 200).setHeader('Content-Type', 'text/html').end(html);
    } catch (err) {
      next(err);
    }
  });

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Agaseke Wishes server running on http://localhost:${PORT}`);
  });
}

startServer();
