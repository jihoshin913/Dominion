import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { X, Send } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { Badge } from '../shared/Badge';
import { StatBar } from '../shared/StatBar';
import { RadarChart } from '../shared/RadarChart';
import { statusColors, departmentColors } from '../../utils/colors';

interface Props {
  agentId: string;
  onClose: () => void;
}

export function AgentDetail({ agentId, onClose }: Props) {
  const agents = useGameStore(s => s.agents);
  const relationships = useGameStore(s => s.relationships);
  const addMessage = useGameStore(s => s.addMessage);
  const [directive, setDirective] = useState('');

  const agent = agents.get(agentId);
  if (!agent) return null;

  const agentRelationships = relationships.filter(r => r.from === agentId || r.to === agentId);

  const handleSendDirective = useCallback(() => {
    if (!directive.trim()) return;
    addMessage({
      id: `msg-${Date.now()}`,
      channelId: `dm-${agentId}`,
      senderId: 'player',
      senderName: 'You',
      senderRole: 'Sovereign',
      senderAvatar: '👑',
      senderDepartment: 'Governance',
      timestamp: 'Now',
      content: directive,
      mentions: [agent.name],
      referencedEntities: [],
      messageType: 'player_directive',
      isPinned: false,
    });
    setDirective('');
  }, [directive, agentId, agent.name, addMessage]);

  return (
    <motion.div
      className="w-full h-full overflow-y-auto"
      style={{ background: 'var(--bg-deep)' }}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
    >
      {/* Header */}
      <div
        className="p-6 border-b flex items-start justify-between"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-start gap-5">
          <div className="relative">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
              style={{ background: 'var(--bg-surface)', border: `3px solid ${departmentColors[agent.department] || '#6a6a6a'}` }}
            >
              {agent.avatar}
            </div>
            <div
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2"
              style={{
                background: statusColors[agent.status] || '#6a6a6a',
                borderColor: 'var(--bg-deep)',
              }}
            />
          </div>
          <div>
            <h2 className="font-display text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
              {agent.name}
            </h2>
            <p className="text-base mt-0.5" style={{ color: 'var(--text-secondary)' }}>{agent.role}</p>
            <p className="text-sm mt-1 font-semibold" style={{ color: departmentColors[agent.department] || 'var(--text-tertiary)' }}>
              {agent.department}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 rounded transition-colors" style={{ color: 'var(--text-secondary)' }}>
          <X size={22} />
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Traits */}
        {agent.traits.length > 0 && (
          <Section title="Traits">
            <div className="flex flex-wrap gap-2">
              {agent.traits.map(trait => (
                <Badge key={trait} label={trait} color="var(--accent-gold-dim)" />
              ))}
            </div>
          </Section>
        )}

        {/* Current Task */}
        {agent.currentTask && (
          <Section title="Current Task">
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{agent.currentTask}</p>
          </Section>
        )}

        {/* Current Thought */}
        {agent.currentThought && (
          <Section title="Current Thought">
            <p className="text-sm italic" style={{ color: 'var(--text-primary)' }}>
              "{agent.currentThought}"
            </p>
          </Section>
        )}

        {/* Stats */}
        {agent.stats && Object.keys(agent.stats).length > 0 && (
          <Section title="Stats">
            <div className="flex gap-6">
              <div className="flex-1 space-y-3">
                {Object.entries(agent.stats).map(([key, val]) => (
                  <StatBar key={key} label={key} value={val} />
                ))}
              </div>
              {Object.keys(agent.stats).length >= 3 && (
                <div className="shrink-0">
                  <RadarChart stats={agent.stats} size={180} />
                </div>
              )}
            </div>
          </Section>
        )}

        {/* Relationships */}
        {agentRelationships.length > 0 && (
          <Section title="Relationships">
            <div className="space-y-2.5">
              {agentRelationships.map((rel, i) => {
                const otherId = rel.from === agentId ? rel.to : rel.from;
                const other = agents.get(otherId);
                if (!other) return null;
                const typeColors = {
                  reports_to: 'var(--text-secondary)',
                  allied: 'var(--accent-blue)',
                  conflicting: 'var(--accent-red)',
                  communicating: 'var(--accent-gold)',
                };
                return (
                  <div key={i} className="flex items-center gap-2.5 text-sm">
                    <span className="text-xl">{other.avatar}</span>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{other.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium" style={{
                      color: typeColors[rel.type] || 'var(--text-secondary)',
                      background: 'var(--bg-surface)',
                    }}>
                      {rel.type.replace('_', ' ')}
                    </span>
                    {rel.description && (
                      <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                        — {rel.description}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {/* Recent Actions */}
        {agent.recentActions && agent.recentActions.length > 0 && (
          <Section title="Recent Actions">
            <div className="space-y-2">
              {agent.recentActions.map(action => (
                <div key={action.id} className="flex gap-3 text-sm">
                  <span className="shrink-0 tabular-nums font-medium" style={{ color: 'var(--text-tertiary)' }}>
                    {action.timestamp}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>{action.description}</span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Directive Input */}
        <Section title="Issue Directive">
          <div className="flex gap-2">
            <input
              type="text"
              value={directive}
              onChange={e => setDirective(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSendDirective()}
              placeholder={`Order ${agent.name}...`}
              className="flex-1 bg-transparent text-sm px-4 py-2.5 rounded-lg outline-none font-medium"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              onClick={handleSendDirective}
              disabled={!directive.trim()}
              className="px-4 py-2.5 rounded-lg transition-colors"
              style={{
                background: directive.trim() ? 'var(--accent-gold)' : 'var(--bg-surface)',
                color: directive.trim() ? 'var(--bg-void)' : 'var(--text-tertiary)',
              }}
            >
              <Send size={18} />
            </button>
          </div>
        </Section>
      </div>
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-xs uppercase tracking-widest mb-2.5 font-bold" style={{ color: 'var(--text-secondary)' }}>
        {title}
      </h4>
      {children}
    </div>
  );
}
