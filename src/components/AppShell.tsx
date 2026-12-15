import { useEffect, useState, type ReactNode } from 'react';
import { Gift, LogIn, MailOpen, Moon, Sun, Wand2, X } from 'lucide-react';
import { AgasekeLogo } from './AgasekeLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { getAgasekeUrl } from '../config/app';
import { useAuth } from '../context/AuthContext';
import { getThemePreference, setThemePreference, type ThemePreference } from '../lib/drafts';
import { t } from '../lib/i18n';
import type { Locale } from '../types/card';

export type AppRoute = 'home' | 'new' | 'my-cards' | 'privacy' | 'admin' | 'not-found';

interface AppShellProps {
  currentRoute: AppRoute;
  onNavigate: (path: string) => void;
  locale?: Locale;
  hideBottomNav?: boolean;
  children: ReactNode;
}

export function AppShell({
  currentRoute,
  onNavigate,
  locale = 'en',
  hideBottomNav = false,
  children,
}: AppShellProps) {
  const { user, signInWithGoogle, signOut } = useAuth();
  const [theme, setTheme] = useState<ThemePreference>(() => getThemePreference());
  const [authError, setAuthError] = useState<string | null>(null);
  const copy = t(locale);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (pref: ThemePreference) => {
      if (pref === 'dark') {
        root.classList.add('dark');
      } else if (pref === 'light') {
        root.classList.remove('dark');
      } else {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        root.classList.toggle('dark', media.matches);
      }
    };

    apply(theme);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (theme === 'system') apply('system');
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [theme]);

  const cycleTheme = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    const next: ThemePreference = isCurrentlyDark ? 'light' : 'dark';
    setTheme(next);
    setThemePreference(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-ink dark:bg-ink dark:text-cream transition-colors">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 h-14 border-b border-black/10 dark:border-white/10 bg-cream/90 dark:bg-ink/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-agaseke-red rounded-lg"
            aria-label="Agaseke Wishes Home"
          >
            <AgasekeLogo />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className={`whitespace-nowrap shrink-0 hover:text-ink dark:hover:text-white transition-colors ${
                currentRoute === 'home' ? 'text-ink dark:text-white font-semibold underline underline-offset-4' : ''
              }`}
            >
              {copy.navHome}
            </a>
            <a
              href="/new"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/new');
              }}
              className={`whitespace-nowrap shrink-0 hover:text-ink dark:hover:text-white transition-colors ${
                currentRoute === 'new' ? 'text-ink dark:text-white font-semibold underline underline-offset-4' : ''
              }`}
            >
              {copy.navMakeCard}
            </a>
            <a
              href="/my-cards"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/my-cards');
              }}
              className={`whitespace-nowrap shrink-0 hover:text-ink dark:hover:text-white transition-colors ${
                currentRoute === 'my-cards' ? 'text-ink dark:text-white font-semibold underline underline-offset-4' : ''
              }`}
            >
              {copy.navMyCards}
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className={`whitespace-nowrap shrink-0 hover:text-ink dark:hover:text-white transition-colors ${
                currentRoute === 'privacy' ? 'text-ink dark:text-white font-semibold underline underline-offset-4' : ''
              }`}
            >
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />
            {user ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl btn-festive-outline text-xs font-semibold whitespace-nowrap shrink-0"
                title={user.email || 'Signed in'}
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  signInWithGoogle().catch((err) => {
                    const code = err instanceof Error ? err.message : '';
                    if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
                      return;
                    }
                    if (code.includes('operation-not-supported-in-this-web-view')) {
                      setAuthError('In-app browsers block Google sign-in. Tap the menu and choose "Open in Safari / Chrome".');
                    } else if (code.includes('popup-blocked')) {
                      setAuthError('Sign-in popup was blocked. Allow popups in your browser settings and try again.');
                    } else {
                      setAuthError('Could not complete Google sign-in right now. Check your connection and try again.');
                    }
                  });
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl btn-festive text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {authError && (
        <div
          role="alert"
          className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-300/60 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-100"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              aria-label="Dismiss sign-in notice"
              className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${hideBottomNav ? 'pb-8' : 'pb-20 md:pb-8'}`}>{children}</main>

      {/* Quiet Footer */}
      <footer
        className={`bg-[#F3E5D3]/70 dark:bg-zinc-950 py-8 px-4 text-center text-xs text-zinc-600 dark:text-zinc-400 ${
          hideBottomNav ? '' : 'mb-14 md:mb-0'
        }`}
      >
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            Made by{' '}
            <a
              href={getAgasekeUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink dark:text-cream underline underline-offset-2 hover:text-agaseke-red"
            >
              Agaseke
            </a>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <PWAInstallButton variant="footer" />
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className="hover:text-ink dark:hover:text-cream underline underline-offset-2 whitespace-nowrap"
            >
              Terms &amp; Privacy
            </a>
            <button
              type="button"
              onClick={cycleTheme}
              className="inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              aria-label="Toggle light or dark appearance"
            >
              <Sun className="w-3.5 h-3.5 hidden dark:block" />
              <Moon className="w-3.5 h-3.5 block dark:hidden" />
              <span className="dark:hidden">Dark</span>
              <span className="hidden dark:inline">Light</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (3 tabs, >=44px tap targets, compact 56px height) */}
      {!hideBottomNav && (
        <nav
          aria-label="Primary mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-black/10 dark:border-white/10 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md"
        >
          <div className="grid grid-cols-3 h-full max-w-md mx-auto">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                currentRoute === 'home'
                  ? 'text-agaseke-red font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Gift className="w-5 h-5" />
              <span>{copy.navHome}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/new')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                currentRoute === 'new'
                  ? 'text-agaseke-red font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Wand2 className="w-5 h-5" />
              <span>{copy.navMakeCard}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/my-cards')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                currentRoute === 'my-cards'
                  ? 'text-agaseke-red font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <MailOpen className="w-5 h-5" />
              <span>{copy.navMyCards}</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
