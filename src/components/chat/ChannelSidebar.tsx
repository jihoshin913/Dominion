import { Hash, Bell, MessageCircle, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../stores/gameStore';

export function ChannelSidebar() {
  const channels = useGameStore(s => s.channels);
  const activeChatChannel = useGameStore(s => s.activeChatChannel);
  const setActiveChatChannel = useGameStore(s => s.setActiveChatChannel);

  const grouped = channels.reduce((acc, ch) => {
    if (!acc[ch.category]) acc[ch.category] = [];
    acc[ch.category].push(ch);
    return acc;
  }, {} as Record<string, typeof channels>);

  return (
    <div
      className="w-[260px] h-full shrink-0 overflow-y-auto border-r"
      style={{
        background: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="p-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3 className="font-display text-2xl font-bold tracking-wider uppercase" style={{ color: 'var(--accent-gold)' }}>
          Aurelia
        </h3>
        <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Nation Communications</p>
      </div>

      {Object.entries(grouped).map(([category, chs]) => (
        <CategoryGroup
          key={category}
          category={category}
          channels={chs}
          activeChannel={activeChatChannel}
          onSelect={setActiveChatChannel}
        />
      ))}
    </div>
  );
}

function CategoryGroup({ category, channels, activeChannel, onSelect }: {
  category: string;
  channels: any[];
  activeChannel: string;
  onSelect: (id: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="mt-3">
      <button
        className="flex items-center gap-1.5 px-4 py-1.5 w-full text-left text-xs uppercase tracking-widest font-semibold"
        style={{ color: 'var(--text-secondary)' }}
        onClick={() => setCollapsed(!collapsed)}
      >
        <ChevronDown size={12} className={`transition-transform ${collapsed ? '-rotate-90' : ''}`} />
        {category}
      </button>

      {!collapsed && channels.map(ch => {
        const isActive = ch.id === activeChannel;
        const Icon = ch.isDirectMessage ? MessageCircle : ch.name === 'alerts' ? Bell : Hash;

        return (
          <button
            key={ch.id}
            onClick={() => onSelect(ch.id)}
            className="flex items-center gap-2.5 px-4 py-2 w-full text-left rounded-md mx-1 transition-colors duration-100"
            style={{
              background: isActive ? 'var(--bg-surface)' : 'transparent',
              color: isActive ? 'var(--text-primary)' : ch.unreadCount > 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: ch.unreadCount > 0 ? 700 : 500,
              width: 'calc(100% - 8px)',
            }}
          >
            <Icon size={18} style={{ color: isActive ? 'var(--accent-gold)' : 'var(--text-tertiary)', flexShrink: 0 }} />
            <span className="text-base truncate">{ch.name}</span>
            {ch.unreadCount > 0 && (
              <span
                className="ml-auto min-w-[20px] h-5 flex items-center justify-center rounded-full text-xs font-bold px-1.5 shrink-0"
                style={{ background: 'var(--accent-red)', color: '#fff' }}
              >
                {ch.unreadCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
