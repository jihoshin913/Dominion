import { useMemo } from 'react';
import { useGameStore } from '../../stores/gameStore';

export function MentionAutocomplete({ query, onSelect }: { query: string; onSelect: (name: string) => void }) {
  const agents = useGameStore(s => s.agents);

  const suggestions = useMemo(() => {
    const agentList = Array.from(agents.values());
    const q = query.toLowerCase();

    const groups = [
      { name: 'All', description: 'All agents' },
      { name: 'Military', description: 'Military department' },
      { name: 'Economy', description: 'Economy department' },
      { name: 'Research', description: 'Research department' },
      { name: 'Diplomacy', description: 'Diplomacy department' },
      { name: 'Storyteller', description: 'The game master' },
    ];

    const filtered = [
      ...groups.filter(g => g.name.toLowerCase().includes(q)).map(g => ({
        id: g.name,
        name: g.name,
        subtitle: g.description,
        avatar: g.name === 'Storyteller' ? '📜' : '👥',
      })),
      ...agentList.filter(a => a.name.toLowerCase().includes(q)).map(a => ({
        id: a.id,
        name: a.name,
        subtitle: a.role,
        avatar: a.avatar,
      })),
    ];

    return filtered.slice(0, 8);
  }, [agents, query]);

  if (suggestions.length === 0) return null;

  return (
    <div
      className="absolute bottom-full left-4 right-4 mb-1 rounded-lg overflow-hidden max-h-72 overflow-y-auto"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        boxShadow: '0 -4px 16px rgba(0,0,0,0.4)',
      }}
    >
      {suggestions.map(s => (
        <button
          key={s.id}
          onClick={() => onSelect(s.name)}
          className="flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors duration-100"
          style={{ color: 'var(--text-primary)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <span className="text-xl">{s.avatar}</span>
          <div>
            <div className="text-sm font-bold">{s.name}</div>
            <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{s.subtitle}</div>
          </div>
        </button>
      ))}
    </div>
  );
}
