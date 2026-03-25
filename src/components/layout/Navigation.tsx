import { Map, Users, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../stores/gameStore';

const tabs = [
  { id: 'map' as const, label: 'Map', icon: Map, shortcut: '1' },
  { id: 'agents' as const, label: 'Agents', icon: Users, shortcut: '2' },
  { id: 'chat' as const, label: 'Chat', icon: MessageSquare, shortcut: '3' },
];

export function Navigation() {
  const activeTab = useGameStore(s => s.activeTab);
  const switchTab = useGameStore(s => s.switchTab);
  const channels = useGameStore(s => s.channels);

  const totalUnread = channels.reduce((sum, ch) => sum + ch.unreadCount, 0);

  return (
    <div
      className="h-14 flex items-center justify-center gap-2 shrink-0 border-t z-30"
      style={{
        background: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {tabs.map(tab => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => switchTab(tab.id)}
            className="relative flex items-center gap-2.5 px-8 py-2.5 rounded-lg transition-all duration-150"
            style={{
              background: isActive ? 'var(--bg-surface)' : 'transparent',
              color: isActive ? 'var(--accent-gold)' : 'var(--text-secondary)',
            }}
          >
            <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
            <span className="text-base uppercase tracking-wider font-bold">{tab.label}</span>
            <span
              className="text-xs ml-0.5 opacity-40 font-mono"
            >
              {tab.shortcut}
            </span>

            {isActive && (
              <motion.div
                className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full"
                style={{ background: 'var(--accent-gold)' }}
                layoutId="nav-indicator"
                transition={{ duration: 0.2 }}
              />
            )}

            {tab.id === 'chat' && totalUnread > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[20px] h-5 flex items-center justify-center rounded-full text-xs font-bold px-1.5"
                style={{
                  background: 'var(--accent-red)',
                  color: '#fff',
                }}
              >
                {totalUnread > 99 ? '99+' : totalUnread}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
