import { Suspense, lazy, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { applyRouteSeo } from './config/seo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell, type AppRoute } from './components/AppShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { HomePage } from './pages/HomePage';

const EditorPage = lazy(() => import('./pages/EditorPage').then((m) => ({ default: m.EditorPage })));
const MyCardsPage = lazy(() => import('./pages/MyCardsPage').then((m) => ({ default: m.MyCardsPage })));
const PublicCardPage = lazy(() => import('./pages/PublicCardPage').then((m) => ({ default: m.PublicCardPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

function PageSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="h-8 w-48 rounded-xl bg-black/5 dark:bg-white/10 animate-pulse" />
      <div className="h-56 rounded-2xl bg-black/5 dark:bg-white/10 animate-pulse" />
      <div className="h-40 rounded-2xl bg-black/5 dark:bg-white/10 animate-pulse" />
    </div>
  );
}

function PublicCardSkeleton() {
  return (
    <div className="min-h-screen w-full bg-[#0F2242] text-white flex flex-col items-center justify-center p-6">
      <div className="w-[300px] aspect-[4/3] rounded-2xl bg-white/10 animate-pulse border border-white/15" />
      <p className="mt-5 text-sm opacity-75">Preparing your envelope...</p>
    </div>
  );
}

function NotFoundView({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 p-8 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-widest text-agaseke-red">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          That link does not match a page here. You can browse card designs or create a new card.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl btn-festive text-sm font-semibold"
          >
            Browse templates
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/new')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl btn-festive-outline text-sm font-semibold"
          >
            Make a card
          </button>
        </div>
      </div>
    </div>
  );
}

function AppRouter() {
  const [locationState, setLocationState] = useState(() => ({
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    search: typeof window !== 'undefined' ? window.location.search : '',
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: string) => {
    if (path === window.location.pathname + window.location.search) return;
    window.history.pushState({}, '', path);
    const [pathname, searchPart] = path.split('?');
    setLocationState({
      pathname: pathname || '/',
      search: searchPart ? `?${searchPart}` : '',
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const { pathname, search } = locationState;

  useEffect(() => {
    applyRouteSeo(pathname, search);
  }, [pathname, search]);

  // Public card page (/c/:cardId) renders its own full-screen fixed festive layout
  const cardMatch = pathname.match(/^\/c\/([A-Za-z0-9]+)\/?$/);
  if (cardMatch) {
    return (
      <Suspense fallback={<PublicCardSkeleton />}>
        <PublicCardPage cardId={cardMatch[1]} queryString={search} onNavigate={navigate} />
      </Suspense>
    );
  }

  let route: AppRoute = 'not-found';
  if (pathname === '/' || pathname === '' || pathname === '/index.html') route = 'home';
  else if (pathname === '/new' || pathname === '/new/') route = 'new';
  else if (pathname === '/my-cards' || pathname === '/my-cards/') route = 'my-cards';
  else if (pathname === '/privacy' || pathname === '/privacy/') route = 'privacy';
  else if (pathname === '/admin' || pathname === '/admin/') route = 'admin';

  return (
    <AppShell currentRoute={route} onNavigate={navigate}>
      {route === 'home' && <HomePage onNavigate={navigate} />}
      {route === 'not-found' && <NotFoundView onNavigate={navigate} />}
      {route !== 'home' && route !== 'not-found' && (
        <Suspense fallback={<PageSkeleton />}>
          {route === 'new' && <EditorPage queryString={search} onNavigate={navigate} />}
          {route === 'my-cards' && <MyCardsPage onNavigate={navigate} />}
          {route === 'privacy' && <PrivacyPage />}
          {route === 'admin' && <AdminPage onNavigate={navigate} />}
        </Suspense>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
        <OfflineIndicator />
      </AuthProvider>
    </ErrorBoundary>
  );
}
