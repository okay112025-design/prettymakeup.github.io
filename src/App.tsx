import { useEffect, useState } from 'react';
import { AdminPage } from './pages/AdminPage';
import { PublicHomePage } from './pages/PublicHomePage';
import { StaffSession } from './services/auth';

function isAdminPath(): boolean {
  return (
    window.location.pathname.replace(/\/+$/, '') === '/admin' ||
    window.location.hash === '#/admin'
  );
}

export default function App() {
  const [route, setRoute] = useState<'public' | 'admin'>(() =>
    isAdminPath() ? 'admin' : 'public'
  );
  const [staffSession, setStaffSession] = useState<StaffSession | null>(null);

  useEffect(() => {
    const onPop = () => {
      setRoute(isAdminPath() ? 'admin' : 'public');
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  const navigateTo = (target: 'public' | 'admin') => {
    const nextUrl = target === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (route === 'admin') {
    return (
      <AdminPage
        session={staffSession}
        onSessionChange={setStaffSession}
        onNavigateHome={() => navigateTo('public')}
      />
    );
  }

  return <PublicHomePage />;
}
