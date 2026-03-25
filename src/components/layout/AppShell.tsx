import { motion } from 'framer-motion';
import { useGameStore } from '../../stores/gameStore';
import { TopBar } from './TopBar';
import { ResourcePanel } from './ResourcePanel';
import { Navigation } from './Navigation';
import { MapView } from '../map/MapView';
import { AgentsView } from '../agents/AgentsView';
import { ChatView } from '../chat/ChatView';
import { ChatOverlay } from '../chat/ChatOverlay';

export function AppShell() {
  const activeTab = useGameStore(s => s.activeTab);
  const chatOverlayOpen = useGameStore(s => s.chatOverlayOpen);
  const devMode = useGameStore(s => s.devMode);

  return (
    <motion.div
      className="flex flex-col w-full h-full"
      style={{ background: 'var(--bg-deep)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <TopBar />

      {/* Main content area: ResourcePanel is in-flow, not absolute */}
      <div className="flex-1 flex overflow-hidden">
        <ResourcePanel />

        <div className="flex-1 relative overflow-hidden">
          {activeTab === 'map' && <MapView />}
          {activeTab === 'agents' && <AgentsView />}
          {activeTab === 'chat' && <ChatView />}

          {activeTab === 'map' && chatOverlayOpen && <ChatOverlay />}
        </div>
      </div>

      <Navigation />

      {devMode && (
        <div
          className="fixed top-2 right-2 px-3 py-1 rounded text-xs font-bold z-50 tracking-wider"
          style={{
            background: 'var(--accent-gold)',
            color: 'var(--bg-void)',
          }}
        >
          DEV MODE
        </div>
      )}
    </motion.div>
  );
}
