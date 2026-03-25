import type { AgentNode } from '../../types/game';
import { statusColors, departmentColors } from '../../utils/colors';
import { Badge } from '../shared/Badge';

export function AgentTooltip({ agent }: { agent: AgentNode }) {
  return (
    <div className="max-w-[280px]">
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-base"
          style={{ background: 'var(--bg-panel)' }}
        >
          {agent.avatar}
        </div>
        <div>
          <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{agent.name}</div>
          <div className="text-[10px]" style={{ color: departmentColors[agent.department] || 'var(--text-secondary)' }}>
            {agent.role} — {agent.department}
          </div>
        </div>
        <div className="w-2.5 h-2.5 rounded-full ml-auto" style={{ background: statusColors[agent.status] }} />
      </div>

      {agent.currentTask && (
        <div className="text-xs mb-1.5" style={{ color: 'var(--text-primary)' }}>
          {agent.currentTask}
        </div>
      )}

      {agent.traits.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-1.5">
          {agent.traits.slice(0, 3).map(t => (
            <Badge key={t} label={t} color="var(--accent-gold-dim)" />
          ))}
        </div>
      )}

      {agent.position && (
        <div className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
          Located at tile {agent.position.tileId}
        </div>
      )}
    </div>
  );
}
