import { useCallback, useEffect, useRef, useState } from 'react';
import { Flag, MailOpen, Wand2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isBotUserAgent } from '../lib/bot';
import { fetchPublicCard, recordPublicCardOpen, submitCardReport } from '../lib/cardsApi';
import { getTemplateById } from '../templates/data';
import { EnvelopeCardExperience } from '../components/EnvelopeCardExperience';
import type { CardRecord } from '../types/card';

interface PublicCardPageProps {
  cardId: string;
  queryString: string;
  onNavigate: (path: string) => void;
}

const VIEW_DEDUPE_MS = 15000;
const recentViewTimestamps = new Map<string, number>();

export function PublicCardPage({ cardId, queryString, onNavigate }: PublicCardPageProps) {
  const { user, authReady } = useAuth();
  const [card, setCard] = useState<CardRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const recordedOpenRef = useRef<string | null>(null);

  const isPreviewFlag = new URLSearchParams(queryString).get('preview') === '1';

  useEffect(() => {
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow');

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    fetchPublicCard(cardId)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setNotFound(true);
          setCard(null);
        } else {
          setCard(found);
          document.title = `A card for ${found.toName} — Agaseke Wishes`;
        }
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cardId]);

  const trackRecipientView = useCallback(() => {
    if (!authReady || !card || isPreviewFlag) return;
    const isOwner = Boolean(user && user.uid === card.ownerUid);
    if (isOwner) return;
    if (typeof navigator !== 'undefined' && isBotUserAgent(navigator.userAgent)) return;
    if (recordedOpenRef.current === card.id) return;

    const nowMs = Date.now();
    const lastViewMs = recentViewTimestamps.get(card.id) || 0;
    if (nowMs - lastViewMs < VIEW_DEDUPE_MS) {
      recordedOpenRef.current = card.id;
      return;
    }

    recordedOpenRef.current = card.id;
    recentViewTimestamps.set(card.id, nowMs);

    const hadFirstView = Boolean(card.firstViewedAt);
    const nowIso = new Date(nowMs).toISOString();
    setCard((prev) =>
      prev && prev.id === card.id
        ? {
            ...prev,
            viewCount: prev.viewCount + 1,
            firstViewedAt: prev.firstViewedAt || nowIso,
            lastViewedAt: nowIso,
          }
        : prev
    );

    void recordPublicCardOpen(card.id, hadFirstView);
  }, [authReady, card, isPreviewFlag, user]);

  useEffect(() => {
    if (!loading && !notFound) {
      trackRecipientView();
    }
  }, [loading, notFound, trackRecipientView]);

  useEffect(() => {
    if (!reportOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReportOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reportOpen]);

  const handleEnvelopeOpen = () => {
    trackRecipientView();
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!card || reportBusy) return;
    setReportBusy(true);
    setReportError(null);
    try {
      await submitCardReport(card.id, reportReason.trim() || 'Inappropriate content');
      setReportSent(true);
    } catch {
      setReportError('Could not submit your report right now. Please try again.');
    } finally {
      setReportBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#0F2242] text-white flex flex-col items-center justify-center p-6">
        <div className="w-[300px] aspect-[4/3] rounded-2xl bg-white/10 animate-pulse border border-white/15" />
        <p className="mt-5 text-sm opacity-75">Preparing your envelope...</p>
      </div>
    );
  }

  if (notFound || !card) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#101C36] text-[#FFF9EC] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full rounded-3xl border border-white/15 bg-white/5 p-8 backdrop-blur-xs">
          <MailOpen className="w-10 h-10 text-[#F7CE68] mx-auto" />
          <h1 className="mt-4 text-2xl font-bold">This card has flown away</h1>
          <p className="mt-2 text-sm text-zinc-300">
            The link may have expired, or the sender removed this card.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/new')}
            className="mt-6 min-h-[48px] px-6 py-3 rounded-xl btn-festive font-semibold text-sm inline-flex items-center gap-2"
          >
            <Wand2 className="w-4 h-4" />
            <span>Make your own card</span>
          </button>
        </div>
      </div>
    );
  }

  const template = getTemplateById(card.templateId);

  return (
    <>
      <EnvelopeCardExperience
        template={template}
        toName={card.toName}
        fromName={card.fromName}
        message={card.message}
        customTitle={card.customTitle}
        customParticles={card.customParticles}
        customPaletteKey={card.customPaletteKey}
        isPreview={isPreviewFlag}
        onEnvelopeOpen={handleEnvelopeOpen}
        onMakeOwn={() => onNavigate('/')}
        onSayThankYou={(fromFirstName) => {
          const replyTemplate =
            template.locale === 'rw'
              ? 'thanks-mentor'
              : template.season === 'anytime'
              ? 'wishes-bloom'
              : 'thanks-year';
          const qs = new URLSearchParams({
            template: replyTemplate,
            ...(fromFirstName ? { to: fromFirstName } : {}),
          });
          onNavigate(`/new?${qs.toString()}`);
        }}
        onReportClick={() => {
          setReportReason('');
          setReportSent(false);
          setReportError(null);
          setReportOpen(true);
        }}
      />

      {reportOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !reportBusy) setReportOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-card-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 text-ink dark:text-cream p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 id="report-card-title" className="text-lg font-bold flex items-center gap-2">
                <Flag className="w-4 h-4 text-agaseke-red" />
                <span>Report this card</span>
              </h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
                aria-label="Close report dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSent ? (
              <div className="mt-4">
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  Thank you. Our team has received this report and will review the card.
                </p>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="mt-5 min-h-[44px] w-full rounded-xl btn-festive font-semibold text-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="report-reason" className="block text-sm font-medium">
                    Why are you reporting this card?
                  </label>
                  <textarea
                    id="report-reason"
                    rows={3}
                    maxLength={240}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Spam, harassment, or harmful content..."
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-cream/40 dark:bg-zinc-950 text-sm"
                  />
                </div>
                {reportError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">{reportError}</p>
                )}
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="min-h-[46px] w-full rounded-xl btn-festive font-semibold text-sm disabled:opacity-60"
                >
                  {reportBusy ? 'Submitting...' : 'Submit report'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
