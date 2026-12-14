import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { Check, Copy, Download, Eye, EyeOff, ExternalLink, RefreshCw, Search, ShieldAlert, Trash2 } from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  docToCardRecord,
  fetchCardReports,
  isApiBackendAvailable,
  tryFetchJson,
  updateCardReportStatus,
} from '../lib/cardsApi';
import { copyTextToClipboard, getPublicCardUrl } from '../lib/share';
import { TEMPLATES } from '../templates/data';
import type { AdminAuditEntry, CardRecord, CardReportRecord, CardTelemetry, DailyMetricPoint } from '../types/card';

type TimeRange = 'all' | 'today' | '7d' | '30d' | 'season' | 'custom';
type AdminTab = 'overview' | 'cards' | 'reports' | 'users' | 'audit';
type SortKey =
  | 'createdAt'
  | 'id'
  | 'templateId'
  | 'occasion'
  | 'ownerName'
  | 'toName'
  | 'sentVia'
  | 'opened'
  | 'viewCount'
  | 'firstViewedAt'
  | 'lastViewedAt'
  | 'reported'
  | 'hidden';

interface SenderUserRow {
  uid: string;
  displayName: string;
  email: string;
  isAdmin: boolean;
  cardsCreated: number;
  cardsOpened: number;
  totalOpens: number;
  lastActiveAt: string;
}

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

function downloadCsv(filename: string, rows: string[][]) {
  const escaped = rows.map((row) =>
    row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
  );
  const blob = new Blob([escaped.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function daysUntil(monthZeroIndexed: number, day: number): number {
  const now = new Date();
  const target = new Date(now.getFullYear(), monthZeroIndexed, day);
  if (target.getTime() < now.setHours(0, 0, 0, 0)) {
    target.setFullYear(target.getFullYear() + 1);
  }
  return Math.max(0, Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const { user, authReady, isAdmin, getIdToken } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const [cards, setCards] = useState<CardRecord[]>([]);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [telemetryMap, setTelemetryMap] = useState<Record<string, CardTelemetry>>({});
  const [dailyMetrics, setDailyMetrics] = useState<DailyMetricPoint[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);
  const [senderUsers, setSenderUsers] = useState<SenderUserRow[]>([]);
  const [reports, setReports] = useState<CardReportRecord[]>([]);

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [filterTemplate, setFilterTemplate] = useState('all');
  const [filterOccasion, setFilterOccasion] = useState('all');
  const [filterChannel, setFilterChannel] = useState('all');
  const [filterOpened, setFilterOpened] = useState<'all' | 'opened' | 'unopened'>('all');
  const [filterReportedOnly, setFilterReportedOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Reveal message modal & UI feedback
  const [revealedCard, setRevealedCard] = useState<CardRecord | null>(null);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadAdminData = useCallback(
    async (isBackgroundRefresh = false) => {
      if (!user || !isAdmin) return;
      if (isBackgroundRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setActionError(null);
      try {
        const [cardsSnap, usersSnap, loadedReports] = await Promise.all([
          getDocs(query(collection(db, APP_CONFIG.collections.cards), orderBy('createdAt', 'desc'), limit(100))).catch(
            () => getDocs(query(collection(db, APP_CONFIG.collections.cards), limit(100)))
          ),
          getDocs(query(collection(db, APP_CONFIG.collections.users), limit(100))).catch(() => null),
          fetchCardReports().catch(() => [] as CardReportRecord[]),
        ]);

        setReports(loadedReports);
        const openReportedIds = new Set(loadedReports.filter((r) => r.status === 'open').map((r) => r.cardId));

        const emailByUid = new Map<string, string>();
        if (usersSnap) {
          for (const d of usersSnap.docs) {
            const em = d.data()?.email;
            if (typeof em === 'string' && em) {
              emailByUid.set(d.id, em);
            }
          }
        }

        const loadedCards = cardsSnap.docs
          .map((d) => {
            const c = docToCardRecord(d.id, d.data() as Record<string, unknown>);
            if (!c.ownerEmail && emailByUid.has(c.ownerUid)) {
              c.ownerEmail = emailByUid.get(c.ownerUid);
            }
            if (openReportedIds.has(c.id)) {
              c.flags = { ...c.flags, reported: true };
            }
            return c;
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        setCards(loadedCards);
        setLastDoc(cardsSnap.docs[cardsSnap.docs.length - 1] || null);
        setHasMore(cardsSnap.docs.length === 100);

        if (usersSnap) {
          const openedByUid = new Map<string, number>();
          const totalOpensByUid = new Map<string, number>();
          for (const c of loadedCards) {
            if (c.viewCount > 0) {
              openedByUid.set(c.ownerUid, (openedByUid.get(c.ownerUid) || 0) + 1);
              totalOpensByUid.set(c.ownerUid, (totalOpensByUid.get(c.ownerUid) || 0) + c.viewCount);
            }
          }
          const uRows: SenderUserRow[] = usersSnap.docs.map((d) => {
            const data = d.data();
            const lastIso =
              data.lastActiveAt && typeof data.lastActiveAt.toDate === 'function'
                ? data.lastActiveAt.toDate().toISOString()
                : String(data.lastActiveAt || '');
            return {
              uid: d.id,
              displayName: String(data.displayName || ''),
              email: String(data.email || ''),
              isAdmin: Boolean(data.isAdmin),
              cardsCreated: Number(data.cardsCreated || 0),
              cardsOpened: openedByUid.get(d.id) || 0,
              totalOpens: totalOpensByUid.get(d.id) || 0,
              lastActiveAt: lastIso,
            };
          });
          setSenderUsers(uRows);
        }

        // Render Firestore data immediately; optionally merge Node backend telemetry if available
        if (isApiBackendAvailable() !== false) {
          getIdToken()
            .then((token) =>
              token
                ? tryFetchJson<{
                    cards?: Record<string, CardTelemetry>;
                    daily?: DailyMetricPoint[];
                    audit?: AdminAuditEntry[];
                  }>('/api/admin/overview', {
                    headers: { Authorization: `Bearer ${token}` },
                  })
                : null
            )
            .then((overviewRes) => {
              if (!overviewRes || !overviewRes.available || !overviewRes.ok) return;
              const tMap = overviewRes.data.cards || {};
              setTelemetryMap(tMap);
              if (overviewRes.data.daily?.length) setDailyMetrics(overviewRes.data.daily);
              if (overviewRes.data.audit?.length) setAuditLogs(overviewRes.data.audit);
              setCards((prev) =>
                prev.map((c) => {
                  const t = tMap[c.id];
                  if (!t) return c;
                  return {
                    ...c,
                    viewCount: Math.max(c.viewCount, t.viewCount),
                    firstViewedAt: t.firstViewedAt || c.firstViewedAt,
                    lastViewedAt: t.lastViewedAt || c.lastViewedAt,
                    flags: {
                      reported: c.flags.reported || t.reported,
                      hidden: c.flags.hidden || t.hidden,
                    },
                    sentVia: c.sentVia || t.sentVia || null,
                    sentAt: c.sentAt || t.sentAt || null,
                  };
                })
              );
            })
            .catch(() => {});
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, APP_CONFIG.collections.cards);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, isAdmin, getIdToken]
  );

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminData(false);
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdmin, loadAdminData]);

  useEffect(() => {
    if (!revealedCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRevealedCard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [revealedCard]);

  const loadNextPage = async () => {
    if (!lastDoc) return;
    const snap = await getDocs(
      query(collection(db, APP_CONFIG.collections.cards), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(50))
    );
    const emailByUid = new Map(senderUsers.map((u) => [u.uid, u.email]));
    const nextCards = snap.docs.map((d) => {
      const c = docToCardRecord(d.id, d.data() as Record<string, unknown>);
      if (!c.ownerEmail && emailByUid.has(c.ownerUid)) {
        c.ownerEmail = emailByUid.get(c.ownerUid);
      }
      const t = telemetryMap[c.id];
      if (t) {
        c.viewCount = Math.max(c.viewCount, t.viewCount);
        c.firstViewedAt = t.firstViewedAt || c.firstViewedAt;
        c.lastViewedAt = t.lastViewedAt || c.lastViewedAt;
        c.flags = { reported: c.flags.reported || t.reported, hidden: c.flags.hidden || t.hidden };
      }
      return c;
    });
    setCards((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      return [...prev, ...nextCards.filter((n) => !seen.has(n.id))];
    });
    setLastDoc(snap.docs[snap.docs.length - 1] || null);
    setHasMore(snap.docs.length === 50);
  };

  const rangeStartMs = useMemo(() => {
    if (timeRange === 'all') return 0;
    const now = Date.now();
    if (timeRange === 'today') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }
    if (timeRange === '7d') return now - 7 * 86400000;
    if (timeRange === '30d') return now - 30 * 86400000;
    if (timeRange === 'custom' && customStart) {
      const ms = new Date(`${customStart}T00:00:00`).getTime();
      return Number.isNaN(ms) ? 0 : ms;
    }
    return new Date('2026-11-01T00:00:00Z').getTime();
  }, [timeRange, customStart]);

  const rangeEndMs = useMemo(() => {
    if (timeRange === 'custom' && customEnd) {
      const ms = new Date(`${customEnd}T23:59:59`).getTime();
      return Number.isNaN(ms) ? Date.now() + 86400000 : ms;
    }
    return Date.now() + 86400000;
  }, [timeRange, customEnd]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards
      .filter((c) => {
        const createdMs = new Date(c.createdAt).getTime();
        if (!Number.isNaN(createdMs) && (createdMs < rangeStartMs || createdMs > rangeEndMs)) return false;
        if (filterTemplate !== 'all' && c.templateId !== filterTemplate) return false;
        if (filterOccasion !== 'all' && c.occasion !== filterOccasion) return false;
        if (filterChannel === 'unsent' && c.sentVia !== null) return false;
        if (filterChannel !== 'all' && filterChannel !== 'unsent' && c.sentVia !== filterChannel) return false;
        if (filterOpened === 'opened' && c.viewCount === 0) return false;
        if (filterOpened === 'unopened' && c.viewCount > 0) return false;
        if (filterReportedOnly && !c.flags.reported) return false;
        if (q) {
          const hay = `${c.id} ${c.toName} ${c.ownerName} ${c.ownerEmail || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        const val = (item: CardRecord): string | number => {
          switch (sortKey) {
            case 'opened':
              return item.viewCount > 0 ? 1 : 0;
            case 'viewCount':
              return item.viewCount;
            case 'reported':
              return item.flags.reported ? 1 : 0;
            case 'hidden':
              return item.flags.hidden ? 1 : 0;
            case 'sentVia':
              return item.sentVia || '';
            case 'firstViewedAt':
              return item.firstViewedAt || '';
            case 'lastViewedAt':
              return item.lastViewedAt || '';
            default:
              return String((item as unknown as Record<string, unknown>)[sortKey] || '');
          }
        };
        const av = val(a);
        const bv = val(b);
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return 0;
      });
  }, [
    cards,
    search,
    filterTemplate,
    filterOccasion,
    filterChannel,
    filterOpened,
    filterReportedOnly,
    rangeStartMs,
    rangeEndMs,
    sortKey,
    sortDir,
  ]);

  const metrics = useMemo(() => {
    const active = filteredCards.filter((c) => c.status !== 'deleted');
    const sent = active.filter((c) => Boolean(c.sentVia));
    const opened = active.filter((c) => c.viewCount > 0);
    const totalOpens = active.reduce((acc, c) => acc + c.viewCount, 0);
    const whatsapp = active.filter((c) => c.sentVia === 'whatsapp').length;
    const email = active.filter((c) => c.sentVia === 'email').length;
    const copied = active.filter((c) => c.sentVia === 'copied').length;
    const uniqueSenders = new Set(active.map((c) => c.ownerUid)).size;
    const openRate = active.length > 0 ? Math.round((opened.length / active.length) * 100) : 0;

    const templateCounts = new Map<string, number>();
    const occasionCounts = new Map<string, number>();
    for (const c of active) {
      templateCounts.set(c.templateId, (templateCounts.get(c.templateId) || 0) + 1);
      occasionCounts.set(c.occasion, (occasionCounts.get(c.occasion) || 0) + 1);
    }

    return {
      created: active.length,
      sent: sent.length,
      opened: opened.length,
      totalOpens,
      openRate,
      whatsapp,
      email,
      copied,
      uniqueSenders,
      topTemplates: [...templateCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10),
      occasions: [...occasionCounts.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [filteredCards]);

  const senderUsersWithStats = useMemo(() => {
    const openedByUid = new Map<string, number>();
    const totalOpensByUid = new Map<string, number>();
    for (const c of cards) {
      if (c.status === 'deleted') continue;
      if (c.viewCount > 0) {
        openedByUid.set(c.ownerUid, (openedByUid.get(c.ownerUid) || 0) + 1);
        totalOpensByUid.set(c.ownerUid, (totalOpensByUid.get(c.ownerUid) || 0) + c.viewCount);
      }
    }
    return senderUsers.map((u) => ({
      ...u,
      cardsOpened: openedByUid.get(u.uid) ?? u.cardsOpened,
      totalOpens: totalOpensByUid.get(u.uid) ?? u.totalOpens,
    }));
  }, [senderUsers, cards]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleModerate = async (
    card: CardRecord,
    action: 'hide_card' | 'unhide_card' | 'delete_card' | 'reveal_message'
  ) => {
    const token = await getIdToken();
    const reason =
      action === 'reveal_message'
        ? 'Moderating reported or hidden card'
        : `Admin ${action.replace('_', ' ')}`;

    const apiRes = await tryFetchJson<{ audit?: AdminAuditEntry }>(
      `/api/admin/cards/${encodeURIComponent(card.id)}/moderate`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, reason, forceFlagged: card.flags.reported || card.flags.hidden }),
      }
    );

    if (apiRes.available && !apiRes.ok) return;
    if (apiRes.available && apiRes.data.audit) {
      setAuditLogs((prev) => [apiRes.data.audit!, ...prev]);
    }

    if (action === 'reveal_message') {
      setRevealedCard(card);
      return;
    }

    setActionError(null);
    if (action === 'hide_card' || action === 'unhide_card') {
      const hidden = action === 'hide_card';
      try {
        await updateDoc(doc(db, APP_CONFIG.collections.cards, card.id), {
          'flags.hidden': hidden,
          updatedAt: serverTimestamp(),
        });
        setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, flags: { ...c.flags, hidden } } : c)));
      } catch {
        setActionError('Could not update card visibility in Firestore.');
      }
    }

    if (action === 'delete_card') {
      try {
        await updateDoc(doc(db, APP_CONFIG.collections.cards, card.id), {
          status: 'deleted',
          updatedAt: serverTimestamp(),
        });
        setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, status: 'deleted' } : c)));
      } catch {
        setActionError('Could not delete card in Firestore.');
      }
    }
  };

  const handleExportCardsCsv = () => {
    // Explicitly omit private message text from CSV export
    const header = [
      'Created',
      'Card ID',
      'Public Link',
      'Template',
      'Occasion',
      'Sender Name',
      'Sender Email',
      'To Name',
      'Sent Via',
      'Opened',
      'Opens',
      'First Opened',
      'Last Opened',
      'Reported',
      'Hidden',
    ];
    const rows = filteredCards.map((c) => [
      c.createdAt,
      c.id,
      getPublicCardUrl(c.id),
      c.templateId,
      c.occasion,
      c.ownerName,
      c.ownerEmail || '',
      c.toName,
      c.sentVia || 'unsent',
      c.viewCount > 0 ? 'Yes' : 'No',
      String(c.viewCount),
      c.firstViewedAt || '',
      c.lastViewedAt || '',
      c.flags.reported ? 'Yes' : 'No',
      c.flags.hidden ? 'Yes' : 'No',
    ]);
    downloadCsv(`agaseke-wishes-cards-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows]);
  };

  const handleExportUsersCsv = () => {
    const header = ['Name', 'Email', 'Cards Created', 'Cards Opened', 'Total Opens', 'Last Active'];
    const rows = senderUsersWithStats.map((u) => [
      u.displayName,
      u.email,
      String(u.cardsCreated),
      String(u.cardsOpened),
      String(u.totalOpens),
      u.lastActiveAt,
    ]);
    downloadCsv(`agaseke-wishes-senders-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows]);
  };

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  const effectiveDailyMetrics = useMemo(() => {
    if (dailyMetrics.length > 0) return dailyMetrics;
    const byDate = new Map<string, DailyMetricPoint>();
    for (const c of filteredCards) {
      if (c.status === 'deleted') continue;
      const day = c.createdAt.slice(0, 10);
      if (day) {
        const pt = byDate.get(day) || { date: day, cardsCreated: 0, cardsSent: 0, cardViews: 0 };
        pt.cardsCreated += 1;
        if (c.sentVia) pt.cardsSent += 1;
        byDate.set(day, pt);
      }
      if (c.viewCount > 0) {
        const openDay = (c.lastViewedAt || c.firstViewedAt || c.createdAt).slice(0, 10);
        if (openDay) {
          const pt = byDate.get(openDay) || { date: openDay, cardsCreated: 0, cardsSent: 0, cardViews: 0 };
          pt.cardViews += c.viewCount;
          byDate.set(openDay, pt);
        }
      }
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [dailyMetrics, filteredCards]);

  const handleRevealByCardId = async (cardId: string) => {
    const existing = cards.find((c) => c.id === cardId);
    if (existing) {
      await handleModerate({ ...existing, flags: { ...existing.flags, reported: true } }, 'reveal_message');
      return;
    }
    try {
      const snap = await getDoc(doc(db, APP_CONFIG.collections.cards, cardId));
      if (snap.exists()) {
        const fetched = docToCardRecord(snap.id, snap.data() as Record<string, unknown>);
        await handleModerate({ ...fetched, flags: { ...fetched.flags, reported: true } }, 'reveal_message');
      }
    } catch {
      // Ignore
    }
  };

  const handleSetReportStatus = async (reportId: string, status: 'reviewed' | 'dismissed') => {
    await updateCardReportStatus(reportId, status).catch(() => {});
    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
  };

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-64 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
      </div>
    );
  }

  // Non-admins get a clean 404 screen (never reveal /admin existence)
  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold">404 — Page not found</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          The page you requested does not exist.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-agaseke-red text-white text-sm font-semibold"
        >
          Back to home
        </button>
      </div>
    );
  }

  const christmasDays = daysUntil(11, 25);
  const newYearDays = daysUntil(0, 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Super Admin Dashboard</h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Metrics and safety oversight. Private messages stay hidden unless flagged for review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10">
          {(['overview', 'cards', 'reports', 'users', 'audit'] as AdminTab[]).map((tKey) => (
            <button
              key={tKey}
              type="button"
              onClick={() => setTab(tKey)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                tab === tKey ? 'bg-ink text-cream dark:bg-cream dark:text-ink' : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {tKey === 'audit'
                ? 'Audit log'
                : tKey === 'reports' && openReportsCount > 0
                ? `Reports (${openReportsCount})`
                : tKey}
            </button>
          ))}
        </div>
      </div>

      {/* Time Range Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {([
          ['all', 'All time'],
          ['today', 'Today'],
          ['7d', '7 days'],
          ['30d', '30 days'],
          ['season', 'Season to date'],
          ['custom', 'Custom'],
        ] as [TimeRange, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTimeRange(key)}
            className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium border ${
              timeRange === key
                ? 'border-agaseke-red bg-agaseke-red/10 text-agaseke-red'
                : 'border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900'
            }`}
          >
            {label}
          </button>
        ))}

        {timeRange === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-zinc-900"
            />
            <span>to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-zinc-900"
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => loadAdminData(true)}
          disabled={refreshing || loading}
          className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5 ml-auto disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {actionError && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ['Cards created', metrics.created],
                  ['Cards sent', metrics.sent],
                  ['Cards opened', `${metrics.opened} (${metrics.openRate}%)`],
                  ['Total opens', metrics.totalOpens],
                  ['WhatsApp / Email / Copy', `${metrics.whatsapp} / ${metrics.email} / ${metrics.copied}`],
                  ['Unique senders', metrics.uniqueSenders],
                  ['Registered users', senderUsers.length],
                  ['Season countdown', `${christmasDays}d Xmas · ${newYearDays}d NY`],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-4"
                  >
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{label}</p>
                    <p className="mt-1.5 text-xl font-bold tabular-nums">{val}</p>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-5">
                  <h2 className="text-sm font-bold">Daily cards created &amp; opens</h2>
                  {effectiveDailyMetrics.length === 0 ? (
                    <p className="mt-6 text-xs text-zinc-500">No daily activity recorded yet.</p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {effectiveDailyMetrics.slice(-10).map((d) => (
                        <div key={d.date} className="grid grid-cols-12 items-center gap-2 text-xs tabular-nums">
                          <span className="col-span-3 text-zinc-500">{d.date.slice(5)}</span>
                          <div className="col-span-7 flex items-center gap-1.5">
                            <div
                              className="h-2.5 rounded-sm bg-agaseke-red"
                              style={{ width: `${Math.min(100, Math.max(6, d.cardsCreated * 8))}%` }}
                              title={`Created: ${d.cardsCreated}`}
                            />
                            <div
                              className="h-2.5 rounded-sm bg-emerald-600"
                              style={{ width: `${Math.min(100, Math.max(6, d.cardViews * 8))}%` }}
                              title={`Opens: ${d.cardViews}`}
                            />
                          </div>
                          <span className="col-span-2 text-right">
                            {d.cardsCreated}/{d.cardViews}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-5">
                  <h2 className="text-sm font-bold">Top templates &amp; occasions</h2>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2">
                      <p className="font-semibold text-zinc-500">Top templates</p>
                      {metrics.topTemplates.map(([tplId, count]) => (
                        <div key={tplId} className="flex items-center justify-between tabular-nums">
                          <span>{tplId}</span>
                          <span className="font-semibold">{count}</span>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <p className="font-semibold text-zinc-500">By occasion</p>
                      {metrics.occasions.map(([occ, count]) => (
                        <div key={occ} className="flex items-center justify-between capitalize tabular-nums">
                          <span>{occ}</span>
                          <span className="font-semibold">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'cards' && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ID, sender, email, recipient..."
                    className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-cream/40 dark:bg-zinc-950 text-xs"
                  />
                </div>

                <select
                  value={filterTemplate}
                  onChange={(e) => setFilterTemplate(e.target.value)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-950 text-xs"
                >
                  <option value="all">All templates</option>
                  {TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterOccasion}
                  onChange={(e) => setFilterOccasion(e.target.value)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-950 text-xs"
                >
                  <option value="all">All occasions</option>
                  {['wishes', 'birthday', 'wedding', 'friend', 'love', 'thanks', 'family', 'team', 'peace'].map((o) => (
                    <option key={o} value={o}>
                      {o === 'wishes' ? 'best wishes' : o === 'wedding' ? 'wedding day' : o}
                    </option>
                  ))}
                </select>

                <select
                  value={filterChannel}
                  onChange={(e) => setFilterChannel(e.target.value)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-950 text-xs"
                >
                  <option value="all">All channels</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="copied">Copied</option>
                  <option value="unsent">Unsent</option>
                </select>

                <select
                  value={filterOpened}
                  onChange={(e) => setFilterOpened(e.target.value as 'all' | 'opened' | 'unopened')}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-950 text-xs"
                >
                  <option value="all">Opened &amp; unopened</option>
                  <option value="opened">Opened only</option>
                  <option value="unopened">Unopened only</option>
                </select>

                <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterReportedOnly}
                    onChange={(e) => setFilterReportedOnly(e.target.checked)}
                  />
                  <span>Reported only</span>
                </label>

                <button
                  type="button"
                  onClick={handleExportCardsCsv}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-ink dark:bg-cream text-white dark:text-ink text-xs font-semibold inline-flex items-center gap-1.5 ml-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Cards Table */}
              <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-black/10 dark:border-white/10 text-zinc-500">
                      {(
                        [
                          ['createdAt', 'Created'],
                          ['id', 'Card ID'],
                          ['templateId', 'Template'],
                          ['occasion', 'Occasion'],
                          ['ownerName', 'Sender'],
                          ['toName', 'To'],
                          ['sentVia', 'Sent via'],
                          ['opened', 'Opened'],
                          ['viewCount', 'Opens'],
                          ['firstViewedAt', 'First opened'],
                          ['lastViewedAt', 'Last opened'],
                          ['reported', 'Reported'],
                          ['hidden', 'Hidden'],
                        ] as [SortKey, string][]
                      ).map(([k, label]) => (
                        <th key={k} className="p-3 font-semibold whitespace-nowrap">
                          <button type="button" onClick={() => toggleSort(k)} className="hover:text-ink dark:hover:text-white">
                            {label} {sortKey === k ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                          </button>
                        </th>
                      ))}
                      <th className="p-3 font-semibold whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCards.map((c) => {
                      const pubUrl = getPublicCardUrl(c.id);
                      return (
                        <tr
                          key={c.id}
                          className="border-b border-black/5 dark:border-white/5 hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                        >
                          <td className="p-3 whitespace-nowrap">{c.createdAt.slice(0, 10)}</td>
                          <td className="p-3 font-mono whitespace-nowrap">{c.id}</td>
                          <td className="p-3 whitespace-nowrap">{c.templateId}</td>
                          <td className="p-3 capitalize whitespace-nowrap">{c.occasion}</td>
                          <td className="p-3 whitespace-nowrap">
                            <div>{c.ownerName}</div>
                            <div className="text-[11px] text-zinc-500">{c.ownerEmail}</div>
                          </td>
                          <td className="p-3 whitespace-nowrap">{c.toName}</td>
                          <td className="p-3 whitespace-nowrap">{c.sentVia || '—'}</td>
                          <td className="p-3 whitespace-nowrap">{c.viewCount > 0 ? 'Yes' : 'No'}</td>
                          <td className="p-3 whitespace-nowrap">{c.viewCount}</td>
                          <td className="p-3 whitespace-nowrap">
                            {c.firstViewedAt ? c.firstViewedAt.slice(0, 16).replace('T', ' ') : '—'}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            {c.lastViewedAt ? c.lastViewedAt.slice(0, 16).replace('T', ' ') : '—'}
                          </td>
                          <td className="p-3 whitespace-nowrap">{c.flags.reported ? 'Yes' : 'No'}</td>
                          <td className="p-3 whitespace-nowrap">{c.flags.hidden ? 'Yes' : 'No'}</td>
                          <td className="p-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  void copyTextToClipboard(pubUrl).then((ok) => {
                                    if (!ok) return;
                                    setCopiedCardId(c.id);
                                    window.setTimeout(() => setCopiedCardId((cur) => (cur === c.id ? null : cur)), 1800);
                                  });
                                }}
                                title="Copy public link"
                                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                              >
                                {copiedCardId === c.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <a
                                href={pubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open public card"
                                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                              {(c.flags.reported || c.flags.hidden) && (
                                <button
                                  type="button"
                                  onClick={() => handleModerate(c, 'reveal_message')}
                                  title="Reveal reported message"
                                  className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                                >
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleModerate(c, c.flags.hidden ? 'unhide_card' : 'hide_card')}
                                title={c.flags.hidden ? 'Unhide card' : 'Hide card'}
                                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                              >
                                {c.flags.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleModerate(c, 'delete_card')}
                                title="Delete card"
                                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {hasMore && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={loadNextPage}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 text-xs font-semibold"
                  >
                    Load more cards
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-black/10 dark:border-white/10 text-zinc-500">
                    <th className="p-3 font-semibold">Time</th>
                    <th className="p-3 font-semibold">Card ID</th>
                    <th className="p-3 font-semibold">Reason</th>
                    <th className="p-3 font-semibold">Status</th>
                    <th className="p-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-zinc-500">
                        No abuse reports submitted yet.
                      </td>
                    </tr>
                  ) : (
                    reports.map((rep) => (
                      <tr key={rep.id} className="border-b border-black/5 dark:border-white/5">
                        <td className="p-3 whitespace-nowrap">{rep.createdAt.slice(0, 16).replace('T', ' ')}</td>
                        <td className="p-3 font-mono whitespace-nowrap">{rep.cardId}</td>
                        <td className="p-3">{rep.reason}</td>
                        <td className="p-3 capitalize whitespace-nowrap">{rep.status}</td>
                        <td className="p-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRevealByCardId(rep.cardId)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 font-semibold hover:opacity-85"
                            >
                              Reveal card
                            </button>
                            {rep.status === 'open' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSetReportStatus(rep.id, 'reviewed')}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold hover:opacity-85"
                                >
                                  Mark reviewed
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetReportStatus(rep.id, 'dismissed')}
                                  className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 font-medium hover:opacity-85"
                                >
                                  Dismiss
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleExportUsersCsv}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-ink dark:bg-cream text-white dark:text-ink text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Senders CSV</span>
                </button>
              </div>
              <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-black/10 dark:border-white/10 text-zinc-500">
                      <th className="p-3 font-semibold">Name</th>
                      <th className="p-3 font-semibold">Email</th>
                      <th className="p-3 font-semibold">Role</th>
                      <th className="p-3 font-semibold">Cards created</th>
                      <th className="p-3 font-semibold">Cards opened</th>
                      <th className="p-3 font-semibold">Total opens</th>
                      <th className="p-3 font-semibold">Last active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {senderUsersWithStats.map((u) => (
                      <tr key={u.uid} className="border-b border-black/5 dark:border-white/5">
                        <td className="p-3 font-medium">{u.displayName}</td>
                        <td className="p-3">{u.email}</td>
                        <td className="p-3">{u.isAdmin ? 'Admin' : 'User'}</td>
                        <td className="p-3">{u.cardsCreated}</td>
                        <td className="p-3">{u.cardsOpened}</td>
                        <td className="p-3 font-semibold">{u.totalOpens}</td>
                        <td className="p-3">{u.lastActiveAt.slice(0, 16).replace('T', ' ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-black/10 dark:border-white/10 text-zinc-500">
                    <th className="p-3 font-semibold">Time</th>
                    <th className="p-3 font-semibold">Admin</th>
                    <th className="p-3 font-semibold">Card ID</th>
                    <th className="p-3 font-semibold">Action</th>
                    <th className="p-3 font-semibold">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-zinc-500">
                        No moderation audit entries yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((entry) => (
                      <tr key={entry.id} className="border-b border-black/5 dark:border-white/5">
                        <td className="p-3 whitespace-nowrap">{entry.createdAt.slice(0, 19).replace('T', ' ')}</td>
                        <td className="p-3 whitespace-nowrap">{entry.adminEmail}</td>
                        <td className="p-3 font-mono whitespace-nowrap">{entry.cardId}</td>
                        <td className="p-3 whitespace-nowrap">{entry.action}</td>
                        <td className="p-3">{entry.reason}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Reveal Reported Message Modal */}
      {revealedCard && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setRevealedCard(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-zinc-900 p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold">Flagged card message ({revealedCard.id})</h2>
            <p className="text-xs text-zinc-500">
              To: {revealedCard.toName} · From: {revealedCard.fromName}
            </p>
            <div className="rounded-xl border border-black/10 dark:border-white/15 bg-cream/50 dark:bg-zinc-950 p-4 text-sm whitespace-pre-line">
              {revealedCard.message}
            </div>
            <button
              type="button"
              onClick={() => setRevealedCard(null)}
              className="min-h-[44px] w-full rounded-xl bg-ink dark:bg-cream text-white dark:text-ink font-semibold text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
