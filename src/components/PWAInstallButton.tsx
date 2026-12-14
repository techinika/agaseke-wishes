import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'footer';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const buttonClass =
    variant === 'footer'
      ? 'inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap font-medium text-ink dark:text-cream'
      : 'min-h-[40px] px-3 py-2 rounded-xl btn-festive-outline text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClass}
        aria-label="Install Agaseke Wishes app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={variant === 'header' ? 'hidden sm:inline' : ''}>Install app</span>
        {variant === 'header' && <span className="sm:hidden">Install</span>}
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setShowIOSGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-ios-install-title"
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-black/10 dark:border-white/15 bg-cream dark:bg-zinc-900 p-6 shadow-2xl text-left text-ink dark:text-cream"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="pwa-ios-install-title" className="text-base font-bold tracking-tight">
                  Install Agaseke Wishes
                </h2>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  Add Agaseke Wishes to your Home Screen for quick, app-like access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[40px] min-w-[40px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-zinc-500 dark:text-zinc-400"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-lg bg-agaseke-red/12 text-agaseke-red font-semibold text-xs inline-flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Tap the <Share className="w-4 h-4 text-agaseke-red inline shrink-0" />{' '}
                  <strong className="font-semibold text-ink dark:text-cream">Share</strong> button in
                  Safari.
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-lg bg-agaseke-red/12 text-agaseke-red font-semibold text-xs inline-flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Scroll and tap{' '}
                  <PlusSquare className="w-4 h-4 text-agaseke-red inline shrink-0" />{' '}
                  <strong className="font-semibold text-ink dark:text-cream">
                    Add to Home Screen
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-lg bg-agaseke-red/12 text-agaseke-red font-semibold text-xs inline-flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Tap <strong className="font-semibold text-ink dark:text-cream">Add</strong> in the
                  top-right corner.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl btn-festive text-sm font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
