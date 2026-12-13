import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { AdminAuditEntry, CardTelemetry, DailyMetricPoint, SentChannel } from '../src/types/card';

interface StoredCardMeta {
  cardId: string;
  templateId: string;
  occasion: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail: string;
  createdAt: string;
  sentVia: SentChannel | null;
  sentAt: string | null;
}

interface CardViewRecord {
  cardId: string;
  viewedAt: string;
  country: string;
  device: 'mobile' | 'desktop';
  source: 'whatsapp' | 'other';
  isOwner: boolean;
}

interface ReportRecord {
  id: string;
  cardId: string;
  reason: string;
  reportedAt: string;
}

interface TelemetryDatabase {
  cards: Record<string, CardTelemetry>;
  cardMeta: Record<string, StoredCardMeta>;
  views: CardViewRecord[];
  reports: ReportRecord[];
  audit: AdminAuditEntry[];
  daily: Record<string, DailyMetricPoint>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'telemetry.json');
const IP_SALT = process.env.IP_HASH_SALT || crypto.randomBytes(16).toString('hex');

const DEFAULT_DB: TelemetryDatabase = {
  cards: {},
  cardMeta: {},
  views: [],
  reports: [],
  audit: [],
  daily: {},
};

let memoryDb: TelemetryDatabase | null = null;

// In-memory sliding window rate limiter buckets
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter((t) => t > cutoff);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

export function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(`${IP_SALT}:${ip}`).digest('hex').slice(0, 16);
}

function loadDb(): TelemetryDatabase {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<TelemetryDatabase>;
      memoryDb = {
        cards: parsed.cards || {},
        cardMeta: parsed.cardMeta || {},
        views: Array.isArray(parsed.views) ? parsed.views : [],
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        audit: Array.isArray(parsed.audit) ? parsed.audit : [],
        daily: parsed.daily || {},
      };
      return memoryDb;
    }
  } catch {
    // Fall back to fresh DB
  }
  memoryDb = structuredClone(DEFAULT_DB);
  return memoryDb;
}

function saveDb(db: TelemetryDatabase): void {
  memoryDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Ignore disk write failure in read-only environments
  }
}

function todayKey(iso?: string): string {
  return (iso || new Date().toISOString()).slice(0, 10);
}

function ensureDaily(db: TelemetryDatabase, dateKey: string): DailyMetricPoint {
  if (!db.daily[dateKey]) {
    db.daily[dateKey] = {
      date: dateKey,
      cardsCreated: 0,
      cardsSent: 0,
      cardViews: 0,
    };
  }
  return db.daily[dateKey];
}

function ensureCardTelemetry(db: TelemetryDatabase, cardId: string): CardTelemetry {
  if (!db.cards[cardId]) {
    db.cards[cardId] = {
      cardId,
      viewCount: 0,
      firstViewedAt: null,
      lastViewedAt: null,
      reported: false,
      hidden: false,
      sentVia: null,
      sentAt: null,
    };
  }
  return db.cards[cardId];
}

export function recordCardCreatedMetric(meta: Omit<StoredCardMeta, 'createdAt' | 'sentVia' | 'sentAt'>): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.cardMeta[meta.cardId] = {
    ...meta,
    createdAt: now,
    sentVia: null,
    sentAt: null,
  };
  ensureCardTelemetry(db, meta.cardId);
  const daily = ensureDaily(db, todayKey(now));
  daily.cardsCreated += 1;
  saveDb(db);
}

export function recordCardSentMetric(cardId: string, channel: SentChannel): void {
  const db = loadDb();
  const now = new Date().toISOString();
  const t = ensureCardTelemetry(db, cardId);
  if (!t.sentVia) {
    const daily = ensureDaily(db, todayKey(now));
    daily.cardsSent += 1;
  }
  t.sentVia = channel;
  t.sentAt = now;
  if (db.cardMeta[cardId]) {
    db.cardMeta[cardId].sentVia = channel;
    db.cardMeta[cardId].sentAt = now;
  }
  saveDb(db);
}

export function recordCardOpen(params: {
  cardId: string;
  country: string;
  device: 'mobile' | 'desktop';
  source: 'whatsapp' | 'other';
  isOwner: boolean;
}): CardTelemetry {
  const db = loadDb();
  const now = new Date().toISOString();
  const t = ensureCardTelemetry(db, params.cardId);

  if (!params.isOwner) {
    t.viewCount += 1;
    if (!t.firstViewedAt) t.firstViewedAt = now;
    t.lastViewedAt = now;

    db.views.push({
      cardId: params.cardId,
      viewedAt: now,
      country: params.country || 'unknown',
      device: params.device,
      source: params.source,
      isOwner: false,
    });
    if (db.views.length > 10000) {
      db.views = db.views.slice(-8000);
    }

    const daily = ensureDaily(db, todayKey(now));
    daily.cardViews += 1;
    saveDb(db);
  }
  return t;
}

export function recordCardReport(cardId: string, reason: string): void {
  const db = loadDb();
  const t = ensureCardTelemetry(db, cardId);
  t.reported = true;
  db.reports.push({
    id: crypto.randomBytes(8).toString('hex'),
    cardId,
    reason: reason.slice(0, 240),
    reportedAt: new Date().toISOString(),
  });
  saveDb(db);
}

export function getCardTelemetry(cardId: string): CardTelemetry | null {
  const db = loadDb();
  return db.cards[cardId] || null;
}

export function getTelemetryBatch(cardIds: string[]): Record<string, CardTelemetry> {
  const db = loadDb();
  const out: Record<string, CardTelemetry> = {};
  for (const id of cardIds) {
    if (db.cards[id]) out[id] = db.cards[id];
  }
  return out;
}

export function setCardHiddenFlag(cardId: string, hidden: boolean): CardTelemetry {
  const db = loadDb();
  const t = ensureCardTelemetry(db, cardId);
  t.hidden = hidden;
  saveDb(db);
  return t;
}

export function appendAuditEntry(entry: Omit<AdminAuditEntry, 'id' | 'createdAt'>): AdminAuditEntry {
  const db = loadDb();
  const full: AdminAuditEntry = {
    ...entry,
    id: crypto.randomBytes(8).toString('hex'),
    createdAt: new Date().toISOString(),
  };
  db.audit.unshift(full);
  if (db.audit.length > 2000) {
    db.audit = db.audit.slice(0, 2000);
  }
  saveDb(db);
  return full;
}

export function getAllTelemetrySnapshot() {
  const db = loadDb();
  return {
    cards: db.cards,
    cardMeta: db.cardMeta,
    views: db.views,
    reports: db.reports,
    audit: db.audit,
    daily: Object.values(db.daily).sort((a, b) => a.date.localeCompare(b.date)),
  };
}
