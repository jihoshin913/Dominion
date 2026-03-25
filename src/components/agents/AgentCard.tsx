import type { AgentNode } from '../../types/game';
import { statusColors } from '../../utils/colors';

interface Props {
  agent: AgentNode;
  compact?: boolean;
}

export function AgentCard({ agent, compact }: Props) {
  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-base">{agent.avatar}</span>
        <span className="text-sm" style={{ color: 'var(--text-primary)' }}>{agent.name}</span>
        <div className="w-2 h-2 rounded-full" style={{ background: statusColors[agent.status] }} />
      </div>
    );
  }

  return (
    <div
      className="flex items-start gap-3 p-3 rounded"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
    >
      <div className="relative shrink-0">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl" style={{ background: 'var(--bg-panel)' }}>
          {agent.avatar}
        </div>
        <div
          className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
          style={{ background: statusColors[agent.status], borderColor: 'var(--bg-surface)' }}
        />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{agent.name}</div>
        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{agent.role}</div>
        {agent.currentThought && (
          <div className="text-[11px] italic mt-1 truncate" style={{ color: 'var(--text-tertiary)' }}>
            {agent.currentThought}
          </div>
        )}
      </div>
    </div>
  );
}
