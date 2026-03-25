import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useGameStore } from './stores/gameStore';
import { AppShell } from './components/layout/AppShell';
import { LoadingScreen } from './components/layout/LoadingScreen';
import { useMockWebSocket } from './hooks/useWebSocket';

function App() {
  const connected = useGameStore(s => s.connected);
  useMockWebSocket();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const store = useGameStore.getState();
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

      if (isInput) return;

      switch (e.key) {
        case '1': store.switchTab('map'); break;
        case '2': store.switchTab('agents'); break;
        case '3': store.switchTab('chat'); break;
        case ' ':
          e.preventDefault();
          store.setSpeed(store.speed === 0 ? 1 : 0);
          break;
        case 'Escape':
          store.selectTile(null);
          store.selectAgent(null);
          break;
        case '/':
          e.preventDefault();
          store.switchTab('chat');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <AnimatePresence mode="wait">
      {!connected ? <LoadingScreen key="loading" /> : <AppShell key="app" />}
    </AnimatePresence>
  );
}

export default App;
