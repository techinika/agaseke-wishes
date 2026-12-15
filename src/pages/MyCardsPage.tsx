import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  CopyPlus,
  ExternalLink,
  MailOpen,
  PenLine,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchMyCards, softDeleteCard, subscribeMyCards } from '../lib/cardsApi';
import { createNewDraft, saveDraft } from '../lib/drafts';
import { copyTextToClipboard, getPublicCardUrl } from '../lib/share';
import { getTemplateById, resolvePalette } from '../templates/data';
import { CardCover } from '../components/CardCover';
import { LoginGateSheet } from '../components/LoginGateSheet';
import { SendSheet } from '../components/SendSheet';
import type { CardRecord, SentChannel } from '../types/card';

interface MyCardsPageProps {
  onNavigate: (path: string) => void;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MyCardsPage({ onNavigate }: MyCardsPageProps) {
  const { user, authReady } = useAuth();
  const [cards, setCards] = useState<CardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLoginGate, setShowLoginGate] = useState(false);
  const [activeSendCard, setActiveSendCard] = useState<CardRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [openFilter, setOpenFilter] = useState<'all' | 'opened' | 'unopened'>('all');

  const load = useCallback(async () => {
    if (!user) {
      setCards([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMyCards();
      setCards(list);
    } catch {
      setError('Could not load your cards right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setCards([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const unsubscribe = subscribeMyCards(
      user.uid,
      (list) => {
        setCards(list);
        setLoading(false);
      },
      () => {
        setError('Could not load your cards right now. Please try again.');
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [authReady, user]);

  const handleCopy = async (card: CardRecord) => {
    const ok = await copyTextToClipboard(getPublicCardUrl(card.id));
    if (ok) {
      setCopiedId(card.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === card.id ? null : cur)), 2000);
    }
  };

  const handleDelete = async (card: CardRecord) => {
    try {
      await softDeleteCard(card.id);
      setConfirmDeleteId(null);
      setCards((prev) => prev.filter((c) => c.id !== card.id));
    } catch {
      setError('Could not delete this card right now.');
    }
  };

  const handleDuplicate = (card: CardRecord) => {
    const fresh = createNewDraft(card.templateId);
    saveDraft({
      ...fresh,
      fromName: card.fromName,
      message: card.message,
      customTitle: card.customTitle,
      customParticles: card.customParticles,
      customPaletteKey: card.customPaletteKey,
      locale: card.locale,
      updatedAt: Date.now(),
    });
    onNavigate('/new');
  };

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((c) => {
      if (openFilter === 'opened' && c.viewCount === 0) return false;
      if (openFilter === 'unopened' && c.viewCount > 0) return false;
      if (!q) return true;
      const tplName = getTemplateById(c.templateId).name.toLowerCase();
      return (
        c.toName.toLowerCase().includes(q) ||
        c.occasion.toLowerCase().includes(q) ||
        tplName.includes(q)
      );
    });
  }, [cards, searchQuery, openFilter]);

  if (!authReady || loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-4">
        <div className="h-8 w-44 rounded-xl bg-black/5 dark:bg-white/10 animate-pulse" />
        <div className="h-32 rounded-2xl bg-black/5 dark:bg-white/10 animate-pulse" />
        <div className="h-32 rounded-2xl bg-black/5 dark:bg-white/10 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center">
        <div className="rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 p-7">
          <MailOpen className="w-10 h-10 text-agaseke-red mx-auto" />
          <h1 className="mt-4 text-2xl font-bold">My cards</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
            Sign in to save cards and see when they open.
          </p>
          <button
            type="button"
            onClick={() => setShowLoginGate(true)}
            className="mt-6 min-h-[48px] w-full rounded-xl btn-festive font-semibold text-sm"
          >
            Continue with Google
          </button>
        </div>

        <LoginGateSheet
          open={showLoginGate}
          onClose={() => setShowLoginGate(false)}
          onSignedIn={() => {}}
        />
      </div>
    );
  }

  const totalOpens = cards.reduce((sum, c) => sum + c.viewCount, 0);
  const openedCardsCount = cards.filter((c) => c.viewCount > 0).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My cards</h1>
          {cards.length > 0 && (
            <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
              {cards.length} {cards.length === 1 ? 'card' : 'cards'} · {openedCardsCount} opened · {totalOpens}{' '}
              {totalOpens === 1 ? 'total open' : 'total opens'}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="min-h-[44px] px-3.5 py-2 rounded-xl btn-festive-outline text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/new')}
            className="min-h-[44px] px-4 py-2 rounded-xl btn-festive text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wand2 className="w-4 h-4" />
            <span>Make a card</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {cards.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-8 text-center">
          <h2 className="text-lg font-bold">No cards yet</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Pick a template and share your link.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/new')}
            className="mt-5 min-h-[46px] px-5 py-2.5 rounded-xl btn-festive text-sm font-semibold inline-flex items-center gap-2"
          >
            <Wand2 className="w-4 h-4" />
            <span>Make your first card</span>
          </button>
        </div>
      ) : (
        <>
          {cards.length >= 3 && (
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by recipient, design, or occasion..."
                  aria-label="Search my cards"
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 text-sm focus:outline-2 focus:outline-agaseke-red"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/10 self-start sm:self-auto">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'opened', label: 'Opened' },
                    { id: 'unopened', label: 'Unopened' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOpenFilter(tab.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      openFilter === tab.id
                        ? 'bg-white dark:bg-zinc-800 text-ink dark:text-cream shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-ink dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredCards.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-8 text-center">
              <p className="text-sm font-semibold">No cards match your filter</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setOpenFilter('all');
                }}
                className="mt-3 min-h-[40px] px-4 py-1.5 rounded-xl btn-festive-outline text-xs font-semibold"
              >
                Clear filter
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {filteredCards.map((card) => {
            const tpl = getTemplateById(card.templateId);
            const palette = resolvePalette(tpl, card.customPaletteKey);
            const isOpened = card.viewCount > 0;
            const channelText = card.sentVia
              ? card.sentVia === 'whatsapp'
                ? 'Shared via WhatsApp'
                : card.sentVia === 'email'
                ? 'Shared via Email'
                : 'Link copied'
              : 'Not shared yet';

            return (
              <div
                key={card.id}
                className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-4 flex flex-col sm:flex-row gap-4"
              >
                <div className="w-24 aspect-[3/4] rounded-xl overflow-hidden shrink-0 border border-black/10">
                  <CardCover
                    template={tpl}
                    customTitle={card.customTitle}
                    paletteOverride={palette}
                    compact
                    className="w-full h-full"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-bold truncate">To {card.toName}</h2>

                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                          isOpened ? 'text-emerald-700 dark:text-emerald-400' : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {isOpened ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                        <span>
                          {isOpened
                            ? `Opened ${card.viewCount} ${card.viewCount === 1 ? 'time' : 'times'}`
                            : 'Not opened yet (0)'}
                        </span>
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                      <span>{tpl.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>Created {formatDateTime(card.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{channelText}</span>
                    </div>

                    {isOpened && (
                      <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                        Opens: {card.viewCount} · First opened: {formatDateTime(card.firstViewedAt)} · Last opened:{' '}
                        {formatDateTime(card.lastViewedAt)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setActiveSendCard(card)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl btn-festive text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(card)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl btn-festive-outline text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === card.id ? 'Copied' : 'Copy link'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate(`/new?edit=${encodeURIComponent(card.id)}`)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl btn-festive-outline text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>Edit card</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicate(card)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl btn-festive-outline text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>

                    <a
                      href={`/c/${encodeURIComponent(card.id)}?preview=1`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3 py-1.5 rounded-xl btn-festive-outline text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </a>

                    {confirmDeleteId === card.id ? (
                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={() => handleDelete(card)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-medium"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(card.id)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 inline-flex items-center gap-1 hover:bg-red-50 dark:hover:bg-red-950/30 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
            </div>
          )}
        </>
      )}

      {activeSendCard && (
        <SendSheet
          card={activeSendCard}
          onClose={() => setActiveSendCard(null)}
          onSentRecorded={(channel: SentChannel) => {
            setCards((prev) =>
              prev.map((c) =>
                c.id === activeSendCard.id ? { ...c, sentVia: channel, sentAt: new Date().toISOString() } : c
              )
            );
          }}
          onOpenMyCards={() => setActiveSendCard(null)}
        />
      )}
    </div>
  );
}
