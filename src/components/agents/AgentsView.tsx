import { motion } from 'framer-motion';
import { useGameStore } from '../../stores/gameStore';
import { AgentHierarchy } from './AgentHierarchy';
import { AgentDetail } from './AgentDetail';
import { AgentRosterSidebar } from '../shared/AgentRosterSidebar';

export function AgentsView() {
  const selectedAgentId = useGameStore(s => s.selectedAgentId);
  const selectAgent = useGameStore(s => s.selectAgent);
  const agents = useGameStore(s => s.agents);

  const handleAgentClick = (agentId: string) => {
    selectAgent(agentId);
  };

  if (agents.size === 0) {
    return (
      <motion.div
        className="w-full h-full flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="text-center px-8">
          <p className="font-display text-xl mb-2" style={{ color: 'var(--text-secondary)' }}>
            Your court is empty.
          </p>
          <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            As your nation grows, agents will join your cause.
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="w-full h-full flex"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      {/* Center content */}
      <div className="flex-1 relative overflow-hidden">
        {selectedAgentId ? (
          <AgentDetail agentId={selectedAgentId} onClose={() => selectAgent(null)} />
        ) : (
          <AgentHierarchy onSelectAgent={selectAgent} />
        )}
      </div>

      {/* Right sidebar - shared roster */}
      <AgentRosterSidebar onAgentClick={handleAgentClick} />
    </motion.div>
  );
}
