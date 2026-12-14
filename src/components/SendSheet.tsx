import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Mail, MessageCircle, Share2, X } from 'lucide-react';
import type { CardRecord, SentChannel } from '../types/card';
import { buildCardShareText, buildMailtoUrl, buildWhatsAppUrl, copyTextToClipboard, getPublicCardUrl } from '../lib/share';
import { recordCardSent } from '../lib/cardsApi';

interface SendSheetProps {
  card: CardRecord;
  onClose: () => void;
  onSentRecorded: (channel: SentChannel) => void;
  onOpenMyCards: () => void;
}

export function SendSheet({ card, onClose, onSentRecorded, onOpenMyCards }: SendSheetProps) {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [recordedLabel, setRecordedLabel] = useState<string | null>(
    card.sentVia
      ? card.sentVia === 'whatsapp'
        ? 'Shared via WhatsApp'
        : card.sentVia === 'email'
        ? 'Shared via Email'
        : 'Link copied'
      : null
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const publicUrl = getPublicCardUrl(card.id);
  const waUrl = buildWhatsAppUrl(card.toName, publicUrl);
  const mailUrl = buildMailtoUrl(card.toName, card.fromName, publicUrl, recipientEmail);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const markChannel = async (channel: SentChannel) => {
    const labelMap: Record<SentChannel, string> = {
      whatsapp: 'Shared via WhatsApp',
      email: 'Shared via Email',
      copied: 'Link copied',
    };
    setRecordedLabel(labelMap[channel]);
    onSentRecorded(channel);
    await recordCardSent(card.id, channel);
  };

  const handleCopy = async () => {
    setCopyError(null);
    const ok = await copyTextToClipboard(publicUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
      await markChannel('copied');
    } else {
      setCopyError('Select and copy the link above manually.');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `A card for ${card.toName}`,
        text: buildCardShareText(card.toName, publicUrl),
        url: publicUrl,
      });
      await markChannel('copied');
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-sheet-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 text-ink dark:text-cream border-t sm:border border-black/10 dark:border-white/15 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="send-sheet-title" className="text-xl font-bold">
              How do you want to send it?
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              Your card for <span className="font-semibold">{card.toName}</span> is ready.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Close send options"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Public Link Box */}
        <div className="mt-4 rounded-xl border border-black/10 dark:border-white/15 bg-cream/60 dark:bg-zinc-950 p-3 flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium truncate select-all">{publicUrl}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-black/10 dark:border-white/15 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-zinc-50 dark:hover:bg-zinc-700"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy link'}</span>
          </button>
        </div>
        {copyError && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{copyError}</p>}

        {/* Big Channel Buttons */}
        <div className={`mt-5 grid grid-cols-1 ${canNativeShare ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => markChannel('whatsapp')}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            <span>WhatsApp</span>
          </a>

          <a
            href={mailUrl}
            onClick={() => markChannel('email')}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-ink dark:bg-cream text-white dark:text-ink hover:opacity-90 font-semibold text-sm flex items-center justify-center gap-2.5 transition-opacity"
          >
            <Mail className="w-5 h-5" />
            <span>Email</span>
          </a>

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[52px] px-5 py-3 rounded-xl btn-festive-outline font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          )}
        </div>

        {/* Optional recipient email */}
        <div className="mt-4">
          <label htmlFor="recipient-email-input" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Recipient email (optional, fills your Email app)
          </label>
          <input
            id="recipient-email-input"
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="friend@example.com"
            className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-black/12 dark:border-white/15 bg-white dark:bg-zinc-950 text-sm focus:outline-2 focus:outline-agaseke-red"
          />
        </div>

        {recordedLabel && (
          <p className="mt-4 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Status: {recordedLabel}
          </p>
        )}

        <div className="mt-6 pt-3 flex flex-wrap items-center justify-between gap-3">
          <a
            href={`/c/${encodeURIComponent(card.id)}?preview=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-ink dark:hover:text-white"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open card link</span>
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMyCards();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-cream dark:bg-zinc-800 font-semibold text-sm hover:opacity-90"
          >
            View in My cards
          </button>
        </div>
      </div>
    </div>
  );
}
