import type { GameState, GameEvent, ChatMessage, AgentNode, TileState, TileEvent, Resource, ChatChannel, Notification } from './game';

export type ServerMessage =
  | { type: 'state_sync'; payload: GameState }
  | { type: 'tick'; payload: TickUpdate }
  | { type: 'event'; payload: GameEvent }
  | { type: 'chat_message'; payload: ChatMessage }
  | { type: 'agent_update'; payload: AgentUpdate }
  | { type: 'tile_update'; payload: TileUpdate[] }
  | { type: 'tile_event'; payload: TileEvent }
  | { type: 'tile_event_end'; payload: { id: string } }
  | { type: 'resource_update'; payload: ResourceUpdate }
  | { type: 'channel_update'; payload: ChannelUpdate }
  | { type: 'notification'; payload: Notification };

export type ClientMessage =
  | { type: 'directive'; payload: { text: string; channel: string; mentions: string[] } }
  | { type: 'set_speed'; payload: { speed: 0 | 1 | 2 | 3 } }
  | { type: 'tile_action'; payload: { tileId: string; action: string } }
  | { type: 'agent_directive'; payload: { agentId: string; text: string } };

export interface TickUpdate {
  gameClock: { day: number; year: number; season: string; tickRate: number };
  resources: Resource[];
}

export interface AgentUpdate {
  agentId: string;
  changes: Partial<AgentNode>;
}

export interface TileUpdate {
  tileId: string;
  changes: Partial<TileState>;
}

export interface ResourceUpdate {
  resources: Resource[];
}

export interface ChannelUpdate {
  channel: ChatChannel;
}
