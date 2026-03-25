import { motion } from 'framer-motion';
import { ChannelSidebar } from './ChannelSidebar';
import { MessageFeed } from './MessageFeed';
import { MessageComposer } from './MessageComposer';
import { AgentRosterSidebar } from '../shared/AgentRosterSidebar';
import { useGameStore } from '../../stores/gameStore';

export function ChatView() {
  const selectAgent = useGameStore(s => s.selectAgent);
  const setActiveChatChannel = useGameStore(s => s.setActiveChatChannel);

  const handleAgentClick = (agentId: string) => {
    // Open DM channel with agent
    const dmChannelId = `dm-${agentId}`;
    setActiveChatChannel(dmChannelId);
  };

  return (
    <motion.div
      className="w-full h-full flex"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <ChannelSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <MessageFeed />
        <MessageComposer />
      </div>
      <AgentRosterSidebar onAgentClick={handleAgentClick} />
    </motion.div>
  );
}
