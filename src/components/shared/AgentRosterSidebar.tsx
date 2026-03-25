import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { statusColors, departmentColors } from '../../utils/colors';
import type { AgentNode } from '../../types/game';

const departmentIcons: Record<string, string> = {
  Military: '⚔',
  Economy: '⚖',
  Research: '◈',
  Diplomacy: '◇',
  Governance: '⬟',
};

interface AgentRosterSidebarProps {
  onAgentClick: (agentId: string) => void;
}

export function AgentRosterSidebar({ onAgentClick }: AgentRosterSidebarProps) {
  const agents = useGameStore(s => s.agents);

  const grouped = useMemo(() => {
    const groups: Record<string, AgentNode[]> = {};
    agents.forEach(agent => {
      const dept = agent.department || 'Other';
      if (!groups[dept]) groups[dept] = [];
      groups[dept].push(agent);
    });
    return groups;
  }, [agents]);

  return (
    <div
      className="w-[260px] h-full shrink-0 overflow-y-auto border-l"
      style={{
        background: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {Object.entries(grouped).map(([dept, deptAgents]) => (
        <DepartmentGroup
          key={dept}
          department={dept}
          agents={deptAgents}
          onAgentClick={onAgentClick}
        />
      ))}
    </div>
  );
}

function DepartmentGroup({ department, agents, onAgentClick }: {
  department: string;
  agents: AgentNode[];
  onAgentClick: (agentId: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const activeCount = agents.filter(a => a.status !== 'idle').length;

  return (
    <div className="mt-2">
      <button
        className="flex items-center gap-2 px-4 py-2 w-full text-left text-xs uppercase tracking-widest font-semibold"
        style={{ color: 'var(--text-secondary)' }}
        onClick={() => setCollapsed(!collapsed)}
      >
        <ChevronDown size={12} className={`transition-transform duration-150 ${collapsed ? '-rotate-90' : ''}`} />
        <span className="text-base">{departmentIcons[department] || '●'}</span>
        <span>{department}</span>
        <span className="ml-auto font-medium">{activeCount} online</span>
      </button>

      <AnimatePresence>
        {!collapsed && agents.map(agent => (
          <AgentEntry key={agent.id} agent={agent} onClick={() => onAgentClick(agent.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function AgentEntry({ agent, onClick }: { agent: AgentNode; onClick: () => void }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      className={`flex items-start gap-3 px-4 py-2.5 w-full text-left rounded-md mx-1 transition-colors duration-100 ${agent.status === 'busy' ? 'animate-shimmer' : ''}`}
      style={{
        background: hovered ? 'var(--bg-hover)' : 'transparent',
        width: 'calc(100% - 8px)',
      }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      layout
    >
      {/* Avatar with status dot */}
      <div className="relative shrink-0">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
          style={{ background: 'var(--bg-surface)' }}
        >
          {agent.avatar}
        </div>
        <div
          className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2"
          style={{
            background: statusColors[agent.status] || '#6a6a6a',
            borderColor: 'var(--bg-panel)',
          }}
        />
      </div>

      {/* Name + role + thought */}
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
          {agent.name}
        </div>
        <div className="text-xs truncate font-medium" style={{ color: 'var(--text-secondary)' }}>
          {agent.role}
        </div>
        {agent.currentThought && (
          <motion.div
            className="text-xs truncate italic mt-0.5"
            style={{ color: 'var(--text-tertiary)' }}
            key={agent.currentThought}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            "{agent.currentThought}"
          </motion.div>
        )}
      </div>
    </motion.button>
  );
}
