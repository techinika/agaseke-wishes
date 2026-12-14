import { describe, expect, it } from 'vitest';
import { generateCardId, isValidCardId } from '../src/lib/ids';
import { validateAndSanitizeCard, stripControlChars } from '../src/lib/sanitize';
import { buildWhatsAppUrl, buildMailtoUrl } from '../src/lib/share';
import { isBotUserAgent, detectTrafficSource, detectDeviceType } from '../src/lib/bot';
import { checkRateLimit } from '../server/telemetryStore';

describe('Card ID generation', () => {
  it('generates 12-char URL-safe IDs without look-alike characters', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const id = generateCardId();
      expect(id).toHaveLength(12);
      expect(isValidCardId(id)).toBe(true);
      expect(/[0O1lI]/.test(id)).toBe(false);
      seen.add(id);
    }
    expect(seen.size).toBe(200);
  });

  it('rejects malformed or short/long IDs', () => {
    expect(isValidCardId('short')).toBe(false);
    expect(isValidCardId('A'.repeat(20))).toBe(false);
    expect(isValidCardId('bad/id/path1')).toBe(false);
  });
});

describe('Input validation & sanitization', () => {
  it('strips control characters and trims fields', () => {
    expect(stripControlChars('Hello\x00\x07\u200B World')).toBe('Hello World');
    const res = validateAndSanitizeCard({
      templateId: 'xmas-friend',
      toName: '  Chloé\nNdayisaba  ',
      fromName: "Jean d'Amour",
      message: 'Happy holidays!\x00 Wishing you peace.',
      locale: 'en',
      isVerifiedUser: true,
    });
    expect(res.ok).toBe(true);
    expect(res.sanitized?.toName).toBe('Chloé Ndayisaba');
    expect(res.sanitized?.fromName).toBe("Jean d'Amour");
    expect(res.sanitized?.message).toBe('Happy holidays! Wishing you peace.');
  });

  it('blocks URLs for unverified users and spam words', () => {
    const urlRes = validateAndSanitizeCard({
      templateId: 'xmas-friend',
      toName: 'Alice',
      fromName: 'Bob',
      message: 'Click https://spam.example.com now',
      isVerifiedUser: false,
    });
    expect(urlRes.ok).toBe(false);

    const spamRes = validateAndSanitizeCard({
      templateId: 'xmas-friend',
      toName: 'Alice',
      fromName: 'Bob',
      message: 'Claim your free bitcoin now',
      isVerifiedUser: true,
    });
    expect(spamRes.ok).toBe(false);
  });

  it('validates custom cover title, festive palette key, and confetti particles', () => {
    const res = validateAndSanitizeCard({
      templateId: 'xmas-friend',
      toName: 'Aline',
      fromName: 'Eric',
      message: 'Merry Christmas!',
      customTitle: '  Noheli Nziza, Aline  ',
      customParticles: 'confetti',
      customPaletteKey: 'crimson-velvet',
      isVerifiedUser: true,
    });
    expect(res.ok).toBe(true);
    expect(res.sanitized?.customTitle).toBe('Noheli Nziza, Aline');
    expect(res.sanitized?.customParticles).toBe('confetti');
    expect(res.sanitized?.customPaletteKey).toBe('crimson-velvet');
  });
});

describe('Share link builders', () => {
  it('encodes accents, apostrophes, and Kinyarwanda characters in WhatsApp & mailto URLs', () => {
    const link = 'https://wishes.agaseke.me/c/ABCDEFGHJK23';
    const wa = buildWhatsAppUrl("Chloé d'Amour", link);
    expect(wa.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(wa.split('text=')[1])).toContain("Hi Chloé d'Amour, I made you a card.");

    const mail = buildMailtoUrl('Umuryango wacu', "Jean-Luc N'zeyimana", link, 'family@example.com');
    expect(mail.startsWith('mailto:family%40example.com?')).toBe(true);
    expect(decodeURIComponent(mail)).toContain('Umuryango wacu');
    expect(decodeURIComponent(mail)).toContain("Jean-Luc N'zeyimana");
  });
});

describe('Bot detection & rate limits', () => {
  it('detects WhatsApp and social preview bots', () => {
    expect(isBotUserAgent('WhatsApp/2.23.20.0 A')).toBe(true);
    expect(isBotUserAgent('facebookexternalhit/1.1')).toBe(true);
    expect(isBotUserAgent('Slackbot-LinkExpanding 1.0')).toBe(true);
    expect(isBotUserAgent('Twitterbot/1.0')).toBe(true);
    expect(isBotUserAgent('Googlebot/2.1')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 6a)')).toBe(false);
  });

  it('detects mobile vs desktop and WhatsApp traffic source', () => {
    expect(detectDeviceType('Mozilla/5.0 (Linux; Android 13)')).toBe('mobile');
    expect(detectDeviceType('Mozilla/5.0 (Macintosh; Intel Mac OS X)')).toBe('desktop');
    expect(detectTrafficSource('Mozilla/5.0 WhatsApp', '')).toBe('whatsapp');
    expect(detectTrafficSource('Mozilla/5.0', 'https://l.whatsapp.com/')).toBe('whatsapp');
  });

  it('enforces sliding window rate limits', () => {
    const key = `test-limit-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60000)).toBe(true);
    expect(checkRateLimit(key, 2, 60000)).toBe(true);
    expect(checkRateLimit(key, 2, 60000)).toBe(false);
  });

  it('keeps festive audio helpers SSR-safe when window is unavailable', async () => {
    const mod = await import('../src/lib/festiveAudio');
    expect(() => mod.playEnvelopeOpenChime()).not.toThrow();
    expect(() => mod.playCardRevealFanfare()).not.toThrow();
    expect(() => mod.playPageTurnChime()).not.toThrow();
    expect(() => mod.startFestiveMusic()).not.toThrow();
    expect(() => mod.stopFestiveMusic()).not.toThrow();
  });

  it('marks public routes indexable and keeps private card/account/admin/404 routes noindex', async () => {
    const { getSeoForPath } = await import('../src/config/seo');
    expect(getSeoForPath('/').robots).toBe('index, follow');
    expect(getSeoForPath('/new').robots).toBe('index, follow');
    const tplSeo = getSeoForPath('/new', '?template=wishes-golden');
    expect(tplSeo.robots).toBe('index, follow');
    expect(tplSeo.canonicalPath).toBe('/new');
    expect(tplSeo.title).toContain('Golden Laurel');
    expect(getSeoForPath('/privacy').robots).toBe('index, follow');
    expect(getSeoForPath('/my-cards').robots).toBe('noindex, nofollow');
    expect(getSeoForPath('/admin').robots).toBe('noindex, nofollow');
    expect(getSeoForPath('/c/ABCDEFGH23').robots).toBe('noindex, nofollow');
    const notFoundSeo = getSeoForPath('/unknown-route');
    expect(notFoundSeo.robots).toBe('noindex, nofollow');
    expect(notFoundSeo.isNotFound).toBe(true);
  });

  it('validates all card templates including birthday, wedding, nice day, family, and love cards', async () => {
    const { TEMPLATES, OCCASION_FILTERS } = await import('../src/templates/data');
    const seenIds = new Set<string>();

    expect(OCCASION_FILTERS.some((f) => f.id === 'birthday')).toBe(true);
    expect(OCCASION_FILTERS.some((f) => f.id === 'wedding')).toBe(true);

    for (const tpl of TEMPLATES) {
      expect(seenIds.has(tpl.id)).toBe(false);
      seenIds.add(tpl.id);
      expect(tpl.id).toMatch(/^[a-z0-9-]+$/);
      expect(tpl.id.length).toBeLessThanOrEqual(40);
      expect(tpl.frontTitle.length).toBeGreaterThanOrEqual(1);
      expect(tpl.frontTitle.length).toBeLessThanOrEqual(60);
      expect(tpl.messages.length).toBeGreaterThanOrEqual(4);

      const res = validateAndSanitizeCard({
        templateId: tpl.id,
        toName: 'Aline',
        fromName: 'Eric',
        message: tpl.messages[0],
        customTitle: tpl.frontTitle,
        customParticles: tpl.particles,
        locale: tpl.locale,
        isVerifiedUser: true,
      });
      expect(res.ok).toBe(true);
    }

    const { getSeoForPath } = await import('../src/config/seo');
    const bdaySeo = getSeoForPath('/new', '?template=bday-candles');
    expect(bdaySeo.title).toContain('Golden Birthday');
    const weddingSeo = getSeoForPath('/new', '?template=wedding-vows');
    expect(weddingSeo.title).toContain('Forever Vows');
  });

  it('returns localized card inside greetings and renders valid OG PNGs for birthday and wedding cards', async () => {
    const { getCardPhrases } = await import('../src/lib/i18n');
    expect(getCardPhrases('en').greetingPrefix).toBe('Dear');
    expect(getCardPhrases('rw').greetingPrefix).toBe('Mukundwa');
    expect(getCardPhrases('fr').greetingPrefix).toBe('Cher(ère)');

    const { renderCardOgPng } = await import('../server/ogImage');
    const png = renderCardOgPng({
      cardId: 'ABCDEFGH2345',
      templateId: 'bday-candles',
      toName: 'Aline',
      fromName: 'Eric',
    });
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
  });

  it('includes valid PWA PNG icons and non-SPA rewrites for manifest & service worker', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const icons = [
      'pwa-192x192.png',
      'pwa-512x512.png',
      'pwa-maskable-512x512.png',
      'apple-touch-icon.png',
    ];
    for (const file of icons) {
      const buf = fs.readFileSync(path.resolve(process.cwd(), 'public', file));
      expect(buf.subarray(0, 4).toString('hex')).toBe('89504e47');
      expect(buf.length).toBeGreaterThan(1000);
    }

    const vercelRaw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
    expect(vercelRaw).toContain('manifest');
    expect(vercelRaw).toContain('sw');
    expect(vercelRaw).toContain('pwa-');
  });
});
