import { useCallback, useEffect, useState } from 'react';
import GameApp from './components/GameApp.tsx';
import TermsPage from './components/TermsPage.tsx';
import { loadSave } from './game/constants.ts';

function isTermsPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  return clean === '/terms' || clean === '/terms-and-conditions';
}

export default function App() {
  const [route, setRoute] = useState<'game' | 'terms'>(() =>
    isTermsPath(window.location.pathname) ? 'terms' : 'game'
  );

  useEffect(() => {
    // Sync theme appearance preference on direct visits to /terms as well
    const save = loadSave();
    if (save.set.look === 'auto') {
      document.documentElement.removeAttribute('data-look');
    } else {
      document.documentElement.setAttribute('data-look', save.set.look);
    }

    const onPopState = () => {
      setRoute(isTermsPath(window.location.pathname) ? 'terms' : 'game');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openTerms = useCallback(() => {
    if (!isTermsPath(window.location.pathname)) {
      window.history.pushState({}, '', '/terms');
    }
    setRoute('terms');
  }, []);

  const openGame = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setRoute('game');
  }, []);

  if (route === 'terms') {
    return <TermsPage onBack={openGame} />;
  }

  return <GameApp onOpenTerms={openTerms} />;
}
