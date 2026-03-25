export interface GameClock {
  day: number;
  year: number;
  season: string;
  tickRate: number;
}

export interface GameState {
  nationId: string;
  nationName: string;
  gameClock: GameClock;
  resources: Resource[];
  tiles: TileState[];
  tileEvents: TileEvent[];
  agents: AgentNode[];
  relationships: AgentRelationship[];
  channels: ChatChannel[];
  recentEvents: GameEvent[];
  interTileArcs: InterTileArc[];
}

export interface InterTileArc {
  id: string;
  type: 'bombardment' | 'invasion' | 'trade_route' | 'scouting_mission' | 'reinforcement';
  sourceTileId: string;
  targetTileId: string;
  color: string;
  intensity: number;
  startedAt: string;
  duration: number;
  label?: string;
}

export interface Resource {
  id: string;
  name: string;
  icon: string;
  value: number;
  delta: number;
  category?: string;
}

export interface TileState {
  id: string;
  hexCoords: { q: number; r: number; s: number };
  position: { lat: number; lon: number };
  biome: string;
  biomeColor: string;
  elevation: number;
  owner: string | null;
  ownerColor: string | null;
  resources: TileResource[];
  agents: string[];
  structures: Structure[];
  contested: boolean;
  activity?: TileActivity;
}

export interface TileActivity {
  type: 'mining' | 'constructing' | 'being_invaded' | 'scouting' | 'fortifying' | 'trading' | 'bombardment' | 'idle';
  label: string;
  progress?: number;
  startedAt: string;
  estimatedCompletion?: string;
}

export interface TileResource {
  resourceId: string;
  name: string;
  abundance: number;
  extractionRate: number;
}

export interface Structure {
  id: string;
  name: string;
  type: string;
  level: number;
  health: number;
}

export interface TileEvent {
  id: string;
  tileId: string;
  eventType: 'combat' | 'construction' | 'trade_route' | 'diplomacy' | 'research' | 'unrest' | 'growth' | 'disaster';
  intensity: number;
  duration: number;
  targetTileId?: string;
  label?: string;
  resourceType?: string;
  startedAt: string;
}

export interface AgentNode {
  id: string;
  name: string;
  role: string;
  department: string;
  status: 'active' | 'idle' | 'busy' | 'conflict';
  traits: string[];
  avatar: string;
  currentTask: string | null;
  currentThought: string | null;
  position: { tileId: string } | null;
  stats?: Record<string, number>;
  recentActions?: AgentAction[];
}

export interface AgentAction {
  id: string;
  timestamp: string;
  description: string;
}

export interface AgentRelationship {
  from: string;
  to: string;
  type: 'reports_to' | 'allied' | 'conflicting' | 'communicating';
  strength: number;
  description?: string;
}

export interface ChatChannel {
  id: string;
  name: string;
  category: string;
  unreadCount: number;
  lastMessage?: ChatMessage;
  isDirectMessage: boolean;
  participants?: string[];
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderAvatar: string;
  senderDepartment: string;
  timestamp: string;
  content: string;
  mentions: string[];
  referencedEntities: EntityReference[];
  messageType: 'narrative' | 'agent_chat' | 'player_directive' | 'system_event';
  isPinned: boolean;
}

export interface EntityReference {
  type: 'tile' | 'agent' | 'resource' | 'event';
  id: string;
  displayName: string;
}

export interface GameEvent {
  id: string;
  timestamp: string;
  type: string;
  title: string;
  description: string;
  involvedAgents: string[];
  involvedTiles: string[];
  impact: ResourceImpact[];
}

export interface ResourceImpact {
  resourceId: string;
  change: number;
}

export interface Notification {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  relatedEntity?: EntityReference;
  timestamp: string;
}
