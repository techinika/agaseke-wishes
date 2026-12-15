import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LoginGateSheetProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (user: User) => Promise<void> | void;
  reason?: string;
}

export function LoginGateSheet({
  open,
  onClose,
  onSignedIn,
  reason = 'Sign in so we can save your card and show you when it is opened.',
}: LoginGateSheetProps) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      const user = await signInWithGoogle();
      if (user) {
        await onSignedIn(user);
        onClose();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or could not complete.';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setError('Sign-in was cancelled. Your card draft is still safe on this device.');
      } else if (msg.includes('operation-not-supported-in-this-web-view')) {
        setError(
          'In-app browsers (like WhatsApp) block Google sign-in. Open this page in Safari or Chrome to continue — your draft is saved.'
        );
      } else if (msg.includes('popup-blocked')) {
        setError('Your browser blocked the sign-in window. Please allow popups and try again.');
      } else if (msg.includes('network-request-failed')) {
        setError('No network connection right now. Your draft stays saved locally until you reconnect.');
      } else {
        setError('Could not complete Google sign-in right now. Your draft is saved locally.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-gate-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 text-ink dark:text-cream border-t sm:border border-black/10 dark:border-white/15 p-6 shadow-2xl">
        <div className="w-10 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="login-gate-title" className="text-lg font-bold">
              Save and send your card
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">{reason}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            aria-label="Close sign in sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="min-h-[48px] w-full flex items-center justify-center gap-3 rounded-xl btn-festive font-semibold text-sm disabled:opacity-60"
          >
            <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 10.9 0 13s.6 4 1.6 6l3.7-2.8z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z"
              />
            </svg>
            <span>{busy ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-xl border border-black/10 dark:border-white/15 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            Keep editing as guest
          </button>
        </div>
      </div>
    </div>
  );
}
