import { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { applyRouteSeo } from './config/seo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell, type AppRoute } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { EditorPage } from './pages/EditorPage';
import { MyCardsPage } from './pages/MyCardsPage';
import { PublicCardPage } from './pages/PublicCardPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { AdminPage } from './pages/AdminPage';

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
    applyRouteSeo(pathname);
  }, [pathname]);

  // Public card page (/c/:cardId) renders its own full-screen fixed festive layout
  const cardMatch = pathname.match(/^\/c\/([A-Za-z0-9]+)\/?$/);
  if (cardMatch) {
    return <PublicCardPage cardId={cardMatch[1]} queryString={search} onNavigate={navigate} />;
  }

  let route: AppRoute = 'home';
  if (pathname === '/new' || pathname === '/new/') route = 'new';
  else if (pathname === '/my-cards' || pathname === '/my-cards/') route = 'my-cards';
  else if (pathname === '/privacy' || pathname === '/privacy/') route = 'privacy';
  else if (pathname === '/admin' || pathname === '/admin/') route = 'admin';

  return (
    <AppShell currentRoute={route} onNavigate={navigate}>
      {route === 'home' && <HomePage onNavigate={navigate} />}
      {route === 'new' && <EditorPage queryString={search} onNavigate={navigate} />}
      {route === 'my-cards' && <MyCardsPage onNavigate={navigate} />}
      {route === 'privacy' && <PrivacyPage />}
      {route === 'admin' && <AdminPage onNavigate={navigate} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
