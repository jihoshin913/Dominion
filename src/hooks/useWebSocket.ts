import { useEffect, useRef } from 'react';
import { useGameStore } from '../stores/gameStore';
import { createMockGameState } from '../mocks/mockGameState';
import { startMockSimulation } from '../mocks/mockWebSocket';

export function useMockWebSocket() {
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const store = useGameStore.getState();

    // Simulate connection delay
    setTimeout(() => {
      const mockState = createMockGameState();

      // Group messages by channel
      const messagesByChannel = new Map<string, typeof mockState.recentMessages>();
      mockState.recentMessages.forEach(msg => {
        const existing = messagesByChannel.get(msg.channelId) || [];
        existing.push(msg);
        messagesByChannel.set(msg.channelId, existing);
      });

      store.syncFullState({
        gameClock: mockState.gameClock,
        resources: mockState.resources,
        tiles: mockState.tiles,
        tileEvents: mockState.tileEvents,
        agents: mockState.agents,
        relationships: mockState.relationships,
        channels: mockState.channels,
        recentEvents: mockState.recentEvents,
        interTileArcs: mockState.interTileArcs,
      });

      // Set messages per channel
      messagesByChannel.forEach((msgs, channelId) => {
        store.setMessages(channelId, msgs);
      });

      store.setConnected(true);
      store.setDevMode(true);

      // Start the simulation loop
      startMockSimulation();
    }, 1500);
  }, []);
}

export function useTooltip() {
  return {
    showTooltip: (_content: React.ReactNode, _x: number, _y: number) => {},
    hideTooltip: () => {},
  };
}
