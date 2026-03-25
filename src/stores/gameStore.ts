import { create } from 'zustand';
import type {
  GameClock,
  Resource,
  TileState,
  TileEvent,
  AgentNode,
  AgentRelationship,
  ChatChannel,
  ChatMessage,
  GameEvent,
  InterTileArc,
} from '../types/game';

interface GameStore {
  // Connection
  connected: boolean;
  devMode: boolean;

  // Game state
  gameClock: GameClock;
  speed: 0 | 1 | 2 | 3;
  resources: Resource[];
  tiles: Map<string, TileState>;
  tileEvents: Map<string, TileEvent>;
  agents: Map<string, AgentNode>;
  relationships: AgentRelationship[];

  // UI state
  activeTab: 'map' | 'agents' | 'chat';
  selectedTileId: string | null;
  selectedAgentId: string | null;
  activeChatChannel: string;
  chatOverlayOpen: boolean;
  chatOverlayHeight: number;
  resourcePanelCollapsed: boolean;

  // Chat
  channels: ChatChannel[];
  messages: Map<string, ChatMessage[]>;

  // Events
  recentEvents: GameEvent[];
  interTileArcs: Map<string, InterTileArc>;

  // Actions
  setConnected: (connected: boolean) => void;
  setDevMode: (devMode: boolean) => void;
  setGameClock: (clock: GameClock) => void;
  setSpeed: (speed: 0 | 1 | 2 | 3) => void;
  setResources: (resources: Resource[]) => void;
  updateTile: (tileId: string, changes: Partial<TileState>) => void;
  setTiles: (tiles: TileState[]) => void;
  addTileEvent: (event: TileEvent) => void;
  removeTileEvent: (id: string) => void;
  setTileEvents: (events: TileEvent[]) => void;
  updateAgent: (agentId: string, changes: Partial<AgentNode>) => void;
  setAgents: (agents: AgentNode[]) => void;
  setRelationships: (relationships: AgentRelationship[]) => void;
  switchTab: (tab: 'map' | 'agents' | 'chat') => void;
  selectTile: (tileId: string | null) => void;
  selectAgent: (agentId: string | null) => void;
  setActiveChatChannel: (channelId: string) => void;
  toggleChatOverlay: () => void;
  setChatOverlayHeight: (height: number) => void;
  toggleResourcePanel: () => void;
  setChannels: (channels: ChatChannel[]) => void;
  addMessage: (message: ChatMessage) => void;
  setMessages: (channelId: string, messages: ChatMessage[]) => void;
  addEvent: (event: GameEvent) => void;
  setRecentEvents: (events: GameEvent[]) => void;
  setInterTileArcs: (arcs: InterTileArc[]) => void;

  // Bulk state sync (for initial load from backend)
  syncFullState: (state: {
    gameClock: GameClock;
    resources: Resource[];
    tiles: TileState[];
    tileEvents: TileEvent[];
    agents: AgentNode[];
    relationships: AgentRelationship[];
    channels: ChatChannel[];
    recentEvents: GameEvent[];
    interTileArcs?: InterTileArc[];
  }) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  // Connection
  connected: false,
  devMode: false,

  // Game state
  gameClock: { day: 1, year: 1, season: 'Spring', tickRate: 1 },
  speed: 1,
  resources: [],
  tiles: new Map(),
  tileEvents: new Map(),
  agents: new Map(),
  relationships: [],

  // UI state
  activeTab: 'map',
  selectedTileId: null,
  selectedAgentId: null,
  activeChatChannel: 'throne-room',
  chatOverlayOpen: false,
  chatOverlayHeight: 50,
  resourcePanelCollapsed: false,

  // Chat
  channels: [],
  messages: new Map(),

  // Events
  recentEvents: [],
  interTileArcs: new Map(),

  // Actions
  setConnected: (connected) => set({ connected }),

  setDevMode: (devMode) => set({ devMode }),

  setGameClock: (gameClock) => set({ gameClock }),

  setSpeed: (speed) => set({ speed }),

  setResources: (resources) => set({ resources }),

  updateTile: (tileId, changes) =>
    set((state) => {
      const newTiles = new Map(state.tiles);
      const existing = newTiles.get(tileId);
      if (existing) {
        newTiles.set(tileId, { ...existing, ...changes });
      }
      return { tiles: newTiles };
    }),

  setTiles: (tiles) =>
    set({
      tiles: new Map(tiles.map((t) => [t.id, t])),
    }),

  addTileEvent: (event) =>
    set((state) => {
      const newEvents = new Map(state.tileEvents);
      newEvents.set(event.id, event);
      return { tileEvents: newEvents };
    }),

  removeTileEvent: (id) =>
    set((state) => {
      const newEvents = new Map(state.tileEvents);
      newEvents.delete(id);
      return { tileEvents: newEvents };
    }),

  setTileEvents: (events) =>
    set({
      tileEvents: new Map(events.map((e) => [e.id, e])),
    }),

  updateAgent: (agentId, changes) =>
    set((state) => {
      const newAgents = new Map(state.agents);
      const existing = newAgents.get(agentId);
      if (existing) {
        newAgents.set(agentId, { ...existing, ...changes });
      }
      return { agents: newAgents };
    }),

  setAgents: (agents) =>
    set({
      agents: new Map(agents.map((a) => [a.id, a])),
    }),

  setRelationships: (relationships) => set({ relationships }),

  switchTab: (activeTab) => set({ activeTab }),

  selectTile: (selectedTileId) => set({ selectedTileId }),

  selectAgent: (selectedAgentId) => set({ selectedAgentId }),

  setActiveChatChannel: (activeChatChannel) => set({ activeChatChannel }),

  toggleChatOverlay: () =>
    set((state) => ({ chatOverlayOpen: !state.chatOverlayOpen })),

  setChatOverlayHeight: (chatOverlayHeight) => set({ chatOverlayHeight }),

  toggleResourcePanel: () =>
    set((state) => ({ resourcePanelCollapsed: !state.resourcePanelCollapsed })),

  setChannels: (channels) => set({ channels }),

  addMessage: (message) =>
    set((state) => {
      const channelId = message.channelId;

      // Update messages map
      const newMessages = new Map(state.messages);
      const existing = newMessages.get(channelId) ?? [];
      newMessages.set(channelId, [...existing, message]);

      // Update channel unreadCount and lastMessage
      const newChannels = state.channels.map((ch) =>
        ch.id === channelId
          ? {
              ...ch,
              unreadCount: ch.unreadCount + 1,
              lastMessage: message,
            }
          : ch
      );

      return { messages: newMessages, channels: newChannels };
    }),

  setMessages: (channelId, messages) =>
    set((state) => {
      const newMessages = new Map(state.messages);
      newMessages.set(channelId, messages);
      return { messages: newMessages };
    }),

  addEvent: (event) =>
    set((state) => ({
      recentEvents: [...state.recentEvents, event],
    })),

  setRecentEvents: (recentEvents) => set({ recentEvents }),

  setInterTileArcs: (arcs) =>
    set({ interTileArcs: new Map(arcs.map((a) => [a.id, a])) }),

  syncFullState: (fullState) =>
    set({
      gameClock: fullState.gameClock,
      resources: fullState.resources,
      tiles: new Map(fullState.tiles.map((t) => [t.id, t])),
      tileEvents: new Map(fullState.tileEvents.map((e) => [e.id, e])),
      agents: new Map(fullState.agents.map((a) => [a.id, a])),
      relationships: fullState.relationships,
      channels: fullState.channels,
      recentEvents: fullState.recentEvents,
      interTileArcs: new Map((fullState.interTileArcs || []).map((a) => [a.id, a])),
    }),
}));
