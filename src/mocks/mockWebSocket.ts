import { useGameStore } from '../stores/gameStore';
import type { ChatMessage } from '../types/game';

const agentThoughts: Record<string, string[]> = {
  Military: [
    'Reviewing northern defenses...',
    'Evaluating troop readiness...',
    'Planning patrol routes along the border...',
    'Analyzing enemy movement patterns...',
    'Considering fortification upgrades...',
    'Drilling new recruits...',
  ],
  Economy: [
    'Optimizing trade routes...',
    'Reviewing tax collection reports...',
    'Negotiating trade terms with Azure...',
    'Calculating quarterly resource projections...',
    'Assessing market fluctuations...',
    'Planning infrastructure investments...',
  ],
  Research: [
    'Studying ancient texts...',
    'Running metallurgy experiments...',
    'Documenting new agricultural techniques...',
    'Analyzing crystal energy patterns...',
    'Reviewing research proposals...',
    'Testing new forging methods...',
  ],
  Diplomacy: [
    'Drafting treaty proposal for Azure Republic...',
    'Monitoring Crimson Empire troop movements...',
    'Assessing diplomatic leverage...',
    'Reviewing intelligence reports...',
    'Planning ambassadorial missions...',
    'Evaluating alliance opportunities...',
  ],
  Governance: [
    'Reviewing population satisfaction metrics...',
    'Planning new settlement locations...',
    'Drafting new civic policies...',
    'Assessing territorial claims...',
    'Organizing council meeting agenda...',
    'Evaluating administrative efficiency...',
  ],
};

const chatMessages: Record<string, Array<{ sender: string; content: string }>> = {
  'throne-room': [
    { sender: 'storyteller', content: 'The winds of change blow across the northern plains. Scouts report unusual activity near the Crimson Empire border.' },
    { sender: 'storyteller', content: 'A traveling merchant caravan arrives from the east, bearing exotic goods and tales of distant lands.' },
    { sender: 'storyteller', content: 'The harvest season draws to a close. Your granaries swell with the fruits of careful management.' },
  ],
  military: [
    { sender: 'military', content: 'Northern patrol reports all clear. No hostile movement detected in the past 12 hours.' },
    { sender: 'military', content: 'Recommend fortifying the mountain pass before winter. Intelligence suggests Crimson scouts have been spotted nearby.' },
    { sender: 'military', content: 'New recruits are showing promise. Training exercises completed with satisfactory results.' },
  ],
  economy: [
    { sender: 'economy', content: 'Trade agreement with Azure Republic generating 15% above projected returns.' },
    { sender: 'economy', content: 'Iron mine output has increased following the new extraction techniques.' },
    { sender: 'economy', content: 'Suggest we invest in additional farmland to support population growth.' },
  ],
  research: [
    { sender: 'research', content: 'Breakthrough in metallurgy! New alloy composition increases weapon durability by 20%.' },
    { sender: 'research', content: 'Agricultural research yielding results — crop yields expected to increase next season.' },
  ],
  diplomacy: [
    { sender: 'diplomacy', content: 'Azure Republic responds favorably to our trade proposal. Formal agreement expected within days.' },
    { sender: 'diplomacy', content: 'Intelligence suggests Crimson Empire is mobilizing forces. Recommend heightened vigilance.' },
  ],
};

let simulationInterval: ReturnType<typeof setInterval> | null = null;

export function startMockSimulation() {
  if (simulationInterval) return;

  let tickCounter = 0;

  simulationInterval = setInterval(() => {
    const store = useGameStore.getState();
    if (store.speed === 0) return;

    const tickMultiplier = store.speed;
    tickCounter++;

    // Update game clock
    const clock = { ...store.gameClock };
    clock.day += tickMultiplier;
    if (clock.day > 30) {
      clock.day = 1;
      const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
      const si = seasons.indexOf(clock.season);
      clock.season = seasons[(si + 1) % 4];
      if (si === 3) clock.year += 1;
    }
    store.setGameClock(clock);

    // Update resources with small random variations
    const resources = store.resources.map(r => ({
      ...r,
      value: Math.max(0, r.value + r.delta * tickMultiplier + Math.round((Math.random() - 0.5) * 3)),
      delta: r.delta + (Math.random() - 0.5) * 0.5,
    }));
    store.setResources(resources);

    // Random agent thought updates (every 3-5 ticks)
    if (tickCounter % (3 + Math.floor(Math.random() * 3)) === 0) {
      const agentArray = Array.from(store.agents.values());
      if (agentArray.length > 0) {
        const randomAgent = agentArray[Math.floor(Math.random() * agentArray.length)];
        const deptThoughts = agentThoughts[randomAgent.department] || agentThoughts['Governance'];
        const newThought = deptThoughts[Math.floor(Math.random() * deptThoughts.length)];
        store.updateAgent(randomAgent.id, { currentThought: newThought });
      }
    }

    // Random chat messages (every 5-8 ticks)
    if (tickCounter % (5 + Math.floor(Math.random() * 4)) === 0) {
      const channelKeys = Object.keys(chatMessages);
      const randomChannel = channelKeys[Math.floor(Math.random() * channelKeys.length)];
      const msgs = chatMessages[randomChannel];
      const randomMsg = msgs[Math.floor(Math.random() * msgs.length)];

      const agentArray = Array.from(store.agents.values());
      let sender = agentArray[0];

      if (randomMsg.sender === 'storyteller') {
        sender = {
          id: 'storyteller',
          name: 'The Storyteller',
          role: 'Narrator',
          department: 'Governance',
          avatar: '📜',
          status: 'active' as const,
          traits: [],
          currentTask: null,
          currentThought: null,
          position: null,
        };
      } else {
        const deptAgents = agentArray.filter(a => a.department.toLowerCase() === randomMsg.sender);
        if (deptAgents.length > 0) {
          sender = deptAgents[Math.floor(Math.random() * deptAgents.length)];
        }
      }

      const message: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        channelId: randomChannel,
        senderId: sender.id,
        senderName: sender.name,
        senderRole: sender.role,
        senderAvatar: sender.avatar,
        senderDepartment: sender.department,
        timestamp: `Day ${clock.day}, Year ${clock.year}`,
        content: randomMsg.content,
        mentions: [],
        referencedEntities: [],
        messageType: randomMsg.sender === 'storyteller' ? 'narrative' : 'agent_chat',
        isPinned: false,
      };

      store.addMessage(message);
    }

    // Random tile events (every 10-15 ticks)
    if (tickCounter % (10 + Math.floor(Math.random() * 6)) === 0) {
      const tileArray = Array.from(store.tiles.values()).filter(t => t.biome !== 'Ocean');
      if (tileArray.length > 0) {
        const randomTile = tileArray[Math.floor(Math.random() * tileArray.length)];
        const eventTypes: Array<'combat' | 'construction' | 'growth' | 'research' | 'trade_route'> = [
          'combat', 'construction', 'growth', 'research', 'trade_route',
        ];
        const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];

        store.addTileEvent({
          id: `event-${Date.now()}`,
          tileId: randomTile.id,
          eventType,
          intensity: 0.3 + Math.random() * 0.7,
          duration: 10 + Math.random() * 20,
          label: eventType.replace('_', ' '),
          startedAt: `Day ${clock.day}, Year ${clock.year}`,
        });

        // Auto-remove after duration
        setTimeout(() => {
          store.removeTileEvent(`event-${Date.now()}`);
        }, 15000);
      }
    }

    // Agent status changes (every 8-12 ticks)
    if (tickCounter % (8 + Math.floor(Math.random() * 5)) === 0) {
      const agentArray = Array.from(store.agents.values());
      if (agentArray.length > 0) {
        const randomAgent = agentArray[Math.floor(Math.random() * agentArray.length)];
        const statuses: Array<'active' | 'idle' | 'busy'> = ['active', 'idle', 'busy'];
        const newStatus = statuses[Math.floor(Math.random() * statuses.length)];
        store.updateAgent(randomAgent.id, { status: newStatus });
      }
    }

  }, 2000); // Tick every 2 seconds at 1x
}

export function stopMockSimulation() {
  if (simulationInterval) {
    clearInterval(simulationInterval);
    simulationInterval = null;
  }
}
