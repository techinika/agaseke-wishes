import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteAllMyCards } from '../lib/cardsApi';
import { clearAllDrafts, loadDrafts } from '../lib/drafts';

export function PrivacyPage() {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [draftCount, setDraftCount] = useState(() => loadDrafts().length);
  const [draftMsg, setDraftMsg] = useState<string | null>(null);

  const handleDeleteAll = async () => {
    if (!user) return;
    setBusy(true);
    setResultMsg(null);
    try {
      const count = await deleteAllMyCards();
      setConfirmDeleteAll(false);
      setResultMsg(
        count > 0
          ? `Removed ${count} card${count === 1 ? '' : 's'} from your account.`
          : 'There were no active cards to remove.'
      );
    } catch {
      setResultMsg('Could not remove your cards right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearDrafts = () => {
    clearAllDrafts();
    setDraftCount(0);
    setDraftMsg('Cleared saved drafts from this browser.');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Terms &amp; Privacy</h1>
      </div>

      <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-6 space-y-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        <h2 className="text-base font-bold text-ink dark:text-cream">What we store</h2>
        <p>
          When you sign in to get a share link, we save your name, email, and the card you wrote. Guest drafts stay in your browser until you sign in.
        </p>
        <div className="pt-2">
          <button
            type="button"
            disabled={draftCount === 0}
            onClick={handleClearDrafts}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-black/15 dark:border-white/15 text-xs font-semibold inline-flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{draftCount > 0 ? `Clear local drafts (${draftCount})` : 'No local drafts saved'}</span>
          </button>
          {draftMsg && <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">{draftMsg}</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-6 space-y-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        <h2 className="text-base font-bold text-ink dark:text-cream">Recipient privacy</h2>
        <p>
          Recipients never sign in. Card links are unguessable, excluded from search engines, and link previews never show your message.
        </p>
      </section>

      <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-6 space-y-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        <h2 className="text-base font-bold text-ink dark:text-cream">Deleting cards</h2>
        <p>
          You can delete any card from <strong>My cards</strong> at any time, and it immediately stops opening.
        </p>
        {user && (
          <div className="pt-2">
            {confirmDeleteAll ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteAll}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 text-white font-semibold text-xs inline-flex items-center gap-2 hover:bg-red-700 disabled:opacity-60"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{busy ? 'Removing cards...' : 'Confirm delete all'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDeleteAll(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-black/15 dark:border-white/15 font-semibold text-xs hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setResultMsg(null);
                  setConfirmDeleteAll(true);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 font-semibold text-xs inline-flex items-center gap-2 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete all my cards</span>
              </button>
            )}
            {resultMsg && <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">{resultMsg}</p>}
          </div>
        )}
      </section>
    </div>
  );
}
