# DOMINION — Frontend Technical Specification

## Project Overview

Dominion is a single-player nation-building strategy game where the player commands AI agents that autonomously manage and expand their empire. Game time ticks continuously while the player is online. The player issues high-level directives to AI agents through a chat interface, and a central Storyteller AI evaluates and resolves all actions, updating the world state in real time.

This spec covers the **frontend only**. All game logic, AI agent orchestration, and state resolution happen on a backend server (not in scope here). The frontend must be architected to **receive state updates from and send player actions to** a backend API via WebSocket, with clean interfaces for future integration.

---

## Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | React 18+ with TypeScript | Type safety, ecosystem, component model |
| Build | Vite | Fast HMR, minimal config |
| 3D Map | Three.js (via `@react-three/fiber` + `@react-three/drei`) | Spherical map rendering, camera controls, raycasting |
| State | Zustand | Lightweight, works well with external updates (WebSocket pushes) |
| Styling | Tailwind CSS + CSS variables for theming | Utility-first, consistent design tokens |
| Animation | Framer Motion | Page transitions, panel animations, hover effects |
| Icons | Lucide React | Clean, consistent icon set |
| WebSocket | Native WebSocket (or socket.io-client if backend uses socket.io) | Real-time bidirectional communication |

---

## Design Direction

### Aesthetic
Dark, atmospheric, cartographic. Think aged parchment meets digital command center. The mood is a war room in a fantasy world — serious, elegant, information-dense but never cluttered.

### Color Palette (CSS Variables)
```
--bg-void:        #08090a       /* deepest background, behind everything */
--bg-deep:        #0e1011       /* main app background */
--bg-panel:       #151718       /* side panels, overlays */
--bg-surface:     #1c1e20       /* cards, input fields, elevated surfaces */
--bg-hover:       #242628       /* hover states on surfaces */
--border-subtle:  #2a2d30       /* panel borders, dividers */
--border-active:  #3a3d42       /* active/focused borders */
--text-primary:   #d4cbb8       /* warm parchment white — main text */
--text-secondary: #7a7668       /* muted — labels, metadata */
--text-tertiary:  #4a4840       /* very muted — disabled, hints */
--accent-gold:    #c9a84c       /* primary accent — player nation, CTAs, highlights */
--accent-gold-dim:#8a7434       /* muted gold — secondary highlights */
--accent-red:     #a85454       /* enemy, danger, warnings */
--accent-blue:    #5478a8       /* allies, water, information */
--accent-green:   #5a9a5b       /* growth, health, success */
--accent-purple:  #7a5a9a       /* espionage, culture, mystery */
```

### Typography
- **Display/Headers**: A serif with character — use `Cormorant Garamond` (Google Fonts). Fallback: `Georgia, serif`.
- **Body/UI**: A clean monospace — use `JetBrains Mono` or `IBM Plex Mono` (Google Fonts). Fallback: `'Courier New', monospace`.
- **Data/Numbers**: Same monospace, tabular figures enabled.

### Motion Principles
- Panels slide and fade (200–300ms ease-out).
- Hover states respond within 100ms.
- Map interactions are smooth and inertial.
- Tooltips appear after 400ms hover delay, fade in over 150ms.
- Never animate anything that blocks the player from acting.

---

## Application Structure

The app has three main views/tabs accessible from a persistent bottom or side navigation bar. Only one is active at a time, but the map continues ticking in the background.

```
App
├── TopBar (always visible)
│   ├── GameLogo + Title
│   └── GameClock + Speed Controls (pause / 1x / 2x / 3x)
│
├── ResourcePanel (vertical, always visible — left edge overlay)
│   └── Dynamic resource list (scrollable, collapsible)
│
├── Navigation (tab switcher — always visible)
│   ├── Map Tab (default)
│   ├── Agents Tab
│   └── Chat Tab
│
├── MapView (Tab 1 — default)
│   ├── 3D Hexagonal Sphere Map (Three.js)
│   ├── TileEventAnimations (explosions, construction, trade routes, etc.)
│   ├── TileHoverTooltip
│   └── TileDetailPanel (click to open side panel)
│
├── AgentsView (Tab 2)
│   ├── Center: AgentHierarchy / RelationshipGraph + AgentDetail
│   └── Right Sidebar: Unified AgentRoster (Discord members-style)
│
├── ChatView (Tab 3 — can also be pulled up as overlay on Map)
│   ├── Left: ChannelSidebar (agent channels, role groups, general)
│   ├── Center: MessageFeed + MessageComposer (with @ mention autocomplete)
│   └── Right Sidebar: Unified AgentRoster (same component as Agents tab)
│
└── AgentRosterSidebar (shared component — right side of Agents + Chat views)
    ├── Grouped by department/role
    └── Per agent: avatar, name, role, status, current thought/action summary
```

---

## Screen 1: Top Bar (Persistent)

Always visible across all tabs. Height: ~56px.

### Left: Branding
- Game icon/logo (a stylized hex or compass rose) + "DOMINION" in Cormorant Garamond, spaced tracking, gold color.

### Center / Right: Game Clock + Speed Controls
- Current game date/time (fantasy calendar, e.g., "Day 47, Year 1 — Spring"). This ticks continuously.
- Speed control: buttons for Pause (⏸), 1× (▶), 2× (▶▶), 3× (▶▶▶). The active speed is highlighted in gold.
- When paused, a subtle "PAUSED" badge pulses gently near the clock.

**Backend interface**: The frontend sends speed change requests to the backend. The backend controls the actual tick rate and streams state updates accordingly.

---

## Resource Panel (Persistent — Left Edge Overlay)

A **vertical panel** fixed to the left edge of the screen, always visible across all tabs. It floats over content with a semi-transparent background so it doesn't eat into the main view's width.

### Layout
- Width: ~180px, collapsible to ~48px (icon-only mode) via a toggle arrow.
- Position: Fixed left edge, below the Top Bar, extending to the bottom of the viewport.
- Background: `--bg-panel` at ~90% opacity with a subtle backdrop blur, so the map/content shows through slightly at the edges.
- Border: right edge has a subtle `--border-subtle` line.

### Content
Each resource is rendered as a **vertical card/row** stacked top to bottom:
- **Resource icon** (left — emoji or Lucide icon, colored by resource type)
- **Resource name** (small, uppercase, `--text-secondary`)
- **Current value** (large, `--text-primary`, monospace tabular figures)
- **Delta indicator**: A `+N/tick` or `-N/tick` below the value in green (`--accent-green`) or red (`--accent-red`), with a smooth fade animation when the delta changes.
- **Sparkline** (optional, stretch goal): A tiny inline chart (~60px wide) showing the resource's value over the last 30 ticks, giving the player a sense of trend.

### Dynamic Behavior
- **Value animation**: When a resource value changes, the number smoothly counts up/down to the new value (tween over ~300ms). If the change is negative, the value text briefly flashes `--accent-red`; if positive, briefly flashes `--accent-green`.
- **New resources**: When the backend adds a new resource type, it animates into the list (slide down + fade in).
- **Removed resources**: Fade out + collapse.
- **Scrollable**: If there are many resources, the panel scrolls vertically with a subtle custom scrollbar.
- **Collapsed mode**: When collapsed to icon-only, each resource shows just its icon and value in a compact stack. Hovering an icon in collapsed mode shows a tooltip with the full name and delta.

### Data
The resource panel must handle **dynamic resource types**. The backend sends a resource manifest with `{ id, name, icon, value, delta }` for each resource. The frontend renders whatever it receives. Do not hardcode resource types.

**Resources** (initial set for mocks — the backend may add or remove types dynamically):
- Gold (●), Wood (▲), Metal (◆), Food (■), Stone (⬟), Population (♦), Influence (✦)

---

## Screen 2: Map View (Tab 1)

The primary screen. A 3D hexagonal sphere that the player can rotate, zoom, and interact with.

### 3D Hexagonal Sphere

**Geometry**: The world is a sphere subdivided into hexagonal tiles (with 12 pentagonal tiles at the vertices, as required by geodesic sphere geometry). Use an icosphere subdivided and dual-meshed to produce hex faces, or use a pre-computed hex sphere mesh.

**Recommended approach**: Generate a geodesic polyhedron (subdivided icosahedron) and convert to its dual (each vertex becomes a hex face). Libraries like `hexasphere.js` or a custom implementation of Goldberg polyhedron can produce the tile geometry. Each tile is a separate clickable mesh.

**Camera**:
- Orbit controls: click-drag to rotate the globe, scroll to zoom in/out.
- Zoom range: from full-globe view down to close-up where individual tiles fill a large portion of the screen.
- Smooth inertial movement — the globe should feel weighty and physical when spun.
- Double-click a tile to center and zoom to it.

**Tile rendering**: Each hex tile is a flat polygon on the sphere surface, rendered as a Three.js mesh. Tile color is determined by:
1. **Base layer — Biome**: Plains (muted green), Forest (dark green), Mountain (grey), Desert (tan), Tundra (pale blue-grey), Ocean/Water (dark blue — not clickable as land tiles), Swamp (dark olive), Volcanic (dark red-brown).
2. **Overlay — Nation ownership**: A translucent color wash or border glow showing which nation controls the tile. Player nation = gold, rivals = their faction colors, unclaimed = no overlay.

**Tile Event Animations**:
Instead of a static resource overlay, tiles display **animated event graphics** that communicate what is actively happening on the map. The backend sends tile event data, and the frontend renders the corresponding visual effect on or above the affected tiles.

Event types and their visual treatments:
- **Combat / Attack**: Explosion particle burst — orange/red sparks radiating outward from the tile, with a brief screen-shake at close zoom. A crossed-swords icon lingers for a few seconds after.
- **Construction / Development**: Animated pickaxe or hammer icon bouncing on the tile, with small dust particles rising. A progress ring around the icon fills over time if duration is known.
- **Trade route**: An animated dashed line (arc) connecting two tiles, with a small caravan/ship icon traveling along it. The line color matches the resource being traded (gold shimmer for gold, green for food, etc.).
- **Agent conversation / Diplomacy**: Speech bubble icons appearing above the tile, gently bobbing. If two tiles are involved (inter-nation diplomacy), show a connecting line with speech bubbles at each end.
- **Research / Discovery**: A glowing lightbulb or star burst effect with radiating rings.
- **Unrest / Rebellion**: Flickering red-orange glow on the tile, like a fire simmering.
- **Growth / Prosperity**: Gentle green particles drifting upward, like pollen or fireflies.
- **Natural disaster**: Appropriate effect — earthquake cracks, flood ripples, volcanic eruption particles.

Implementation:
- Each tile event is a `TileEvent` object from the backend with `{ tileId, eventType, intensity, duration, targetTileId? }`.
- Render events as sprite-based or particle-based overlays positioned above the tile mesh.
- Multiple events can stack on a single tile — layer them vertically.
- Events fade out naturally when their duration expires (backend sends removal, or frontend auto-expires after a timeout).
- At far zoom, simplify events to just a colored dot/glow indicator. At close zoom, show full animated effects.
- Trade routes and diplomatic connections between tiles use `THREE.Line` or `THREE.TubeGeometry` arcs above the sphere surface.

**Tile hover effect**:
- On hover, the tile elevates slightly (translates outward along the sphere normal by a few pixels) and gains a brighter edge highlight.
- A **tooltip** appears near the cursor showing:
  - Tile coordinates (hex grid ID)
  - Biome name
  - Controlling nation (or "Unclaimed")
  - Resources present
  - Any agents stationed here (icons + names)
- Tooltip appears after 300ms hover, fades in smoothly.

**Tile click — Detail Panel**:
- Clicking a tile opens a **side panel** (slides in from the right, ~320px wide) with full details:
  - **Header**: Biome name + tile coordinates. Background color matches biome.
  - **Ownership section**: Nation name, flag/emblem, date acquired.
  - **Geography**: Biome, terrain features, elevation, climate notes. (All provided by backend.)
  - **Resources**: List of resources on this tile with extraction rates.
  - **Agents**: List of agents currently on this tile, each clickable to navigate to their agent detail.
  - **Structures**: Any buildings or improvements built on this tile.
  - **History**: Recent events that occurred on this tile (last 5–10 log entries).
  - **Actions**: Buttons to issue tile-specific directives (e.g., "Fortify this tile", "Build farm here", "Send scouts") — these compose a directive message sent to the backend.
- Clicking another tile updates the panel. Clicking the same tile or hitting ESC / X closes it.

**Dynamic boundaries**:
- Nation borders are rendered as glowing animated lines along tile edges where ownership changes. Use a line geometry that follows the hex edges, with a bloom/glow shader or post-processing effect.
- When territory changes (backend sends update), the border animates — tiles fade from one nation color to another, the border line redraws smoothly.

**Map markers/icons**:
- Agents stationed on tiles appear as small icons/symbols floating slightly above the tile.
- Cities/settlements appear as small 3D markers (a spire, tower, or flag).
- Contested tiles (multiple nations claiming/fighting) have a flickering/pulsing border effect.

### Performance
- Use `InstancedMesh` for tiles if possible to reduce draw calls.
- LOD: at far zoom, simplify tile geometry and hide small markers. At close zoom, show full detail.
- Frustum culling: only render tiles facing the camera (back-face cull the sphere).

---

## Screen 3: Agent Management View (Tab 2)

A full-screen view dedicated to managing, inspecting, and understanding your AI agents. This replaces the map entirely when active (the map still runs in background).

### Layout
```
AgentsView
├── Center (flex): Main Content Area
│   ├── Agent Hierarchy / Relationship Graph (top or full-height, toggle-able)
│   └── Selected Agent Detail (bottom panel or overlay when agent is clicked)
└── Right Sidebar (280px): Unified Agent Roster (Discord members-style)
```

No left sidebar. The right sidebar serves as both the roster and the activity feed.

### Right Sidebar — Unified Agent Roster

Styled like a Discord server's members sidebar. This is a **shared component** reused identically in the Chat view's right sidebar.

**Grouping**: Agents are grouped by department, with collapsible section headers:
- **⚔ Military** — 4 online
- **⚖ Economy** — 3 online
- **◈ Research** — 2 online
- **◇ Diplomacy** — 3 online
- **⬟ Governance** — 2 online

Each agent entry within a group shows (all data from backend):
- **Avatar** (left — circular, small, ~32px)
- **Name** (bold, `--text-primary`)
- **Role title** (small, `--text-secondary`, below name — e.g., "General", "Tax Collector")
- **Status dot**: Active (green), Idle (grey), Busy (amber pulsing), Conflict (red) — positioned on the avatar corner, Discord-style.
- **Current thought/action summary** (1 line, truncated with ellipsis, `--text-tertiary`, italic — e.g., *"Reviewing northern defenses..."*, *"Negotiating trade terms with Azure..."*, *"Idle — awaiting orders"*). This is the key differentiator from a simple roster — the player can glance at the sidebar and see what every agent is thinking/doing right now.

**Hover behavior**: Hovering an agent entry shows an **Info Card Tooltip** with:
- Full avatar + name + role + department
- Current detailed status / task description (full text, not truncated)
- Key traits as badges
- Key stats (2–3 most relevant)
- Location (which tile they're on, if applicable)

**Click behavior**:
- In the **Agents view**: Clicking an agent selects them and shows their full detail in the center panel.
- In the **Chat view**: Clicking an agent opens a DM channel with them.

**Real-time updates**: As the backend sends agent updates, entries animate smoothly — status dots change color, the thought/action text fades and swaps, busy agents show a subtle shimmer effect on their row.

### Center — Agent Hierarchy Visualization

An interactive graph/tree showing the organizational structure and relationships between agents. This is the main content area and takes up the full center width.

**Rendering options (implement one)**:
- A force-directed graph (using D3-force or a similar layout algorithm) where nodes are agents and edges represent reporting relationships, alliances, conflicts, or communication frequency.
- OR a clean organizational tree rendered with nested boxes/cards.

**Node details on the graph**:
- Each node shows the agent's avatar, name, and a color-coded ring matching their status.
- Edges are colored by relationship type: reporting (grey), allied (blue), conflicting (red), communicating (amber dashed).
- Hovering a node highlights all its connections and dims everything else.
- Clicking a node selects that agent for the detail panel.

**This visualization is populated entirely by backend data.** The frontend renders whatever relationship graph the backend provides. Data shape expected:
```typescript
interface AgentNode {
  id: string;
  name: string;
  role: string;
  department: string;
  status: 'active' | 'idle' | 'busy' | 'conflict';
  traits: string[];
  avatar: string;
  currentTask: string | null;
  currentThought: string | null;  // brief summary shown in roster sidebar
  position: { tileId: string } | null;
}

interface AgentRelationship {
  from: string;  // agent ID
  to: string;    // agent ID
  type: 'reports_to' | 'allied' | 'conflicting' | 'communicating';
  strength: number; // 0–1
  description?: string;
}
```

### Center — Selected Agent Detail

When an agent is selected (clicked from the roster sidebar or the hierarchy graph), a detail panel opens in the center area (either replacing the hierarchy or overlaying it as a modal/slide-in):

- **Header**: Large avatar + name + role + status badge.
- **Traits**: Displayed as styled tags/chips with hover tooltips explaining each trait's gameplay effect.
- **Current Task**: What the agent is currently doing, with a progress indicator if applicable. (Text from backend.)
- **Current Thought**: The full, untruncated version of what the agent is currently thinking — their internal reasoning or assessment. This is the "peek behind the curtain" that makes AI agents feel alive.
- **Stats/Abilities**: A set of key metrics for this agent — e.g., Military Skill: 72, Diplomacy: 45, Loyalty: 88. Render as horizontal bars or a small radar chart.
- **Recent Actions**: A scrollable log of this agent's last 10–20 actions/decisions with timestamps.
- **Relationships**: Mini list showing this agent's key relationships with other agents (e.g., "Reports to Commander Asha", "Rivalry with Envoy Kael").
- **Directive Input**: A text input to issue a direct order to this specific agent. This sends a message to the backend tagged with the agent's ID.

---

## Screen 4: Chat View (Tab 3 / Overlay)

This screen functions like a Discord server for your nation. It can be opened as a full tab, OR pulled up as a slide-up overlay panel on top of the Map view (toggled by a floating button or keyboard shortcut).

### Layout
```
ChatView
├── Left Sidebar (220px): Channel List
├── Center: Message Feed + Message Composer (bottom)
└── Right Sidebar (280px): Unified Agent Roster (same shared component as Agents tab)
```

### Left Sidebar — Channels

Organized like a Discord server sidebar:

**Category: General**
- `#throne-room` — Main channel where the Storyteller narrates events and the player issues broad directives.
- `#alerts` — System alerts, warnings, urgent events. Read-only from agents.

**Category: Departments**
- `#military` — All military agents' discussions, reports, and orders.
- `#economy` — Trade, taxation, resource management chatter.
- `#research` — Discovery reports, research proposals, tech discussions.
- `#diplomacy` — Foreign affairs, espionage reports, treaty negotiations.

**Category: Direct Messages**
- Individual DM threads with specific agents. These are created when the player @-mentions an agent or clicks "Message" from the agent detail panel.

Each channel shows:
- Channel name
- Unread indicator (bold name + count badge) if there are new messages since last viewed.
- A subtle icon indicating the channel type.

**Channels are dynamic.** The backend may create new channels (e.g., a `#war-council` channel when war is declared, or a `#trade-summit` for a specific negotiation). The frontend renders whatever channels the backend provides.

### Center — Message Feed

Messages render in chronological order, visually styled like Discord/Slack:

Each message shows:
- **Agent avatar** (left side, circular)
- **Agent name** (bold, colored by department — gold for military, green for economy, blue for diplomacy, purple for research, white for Storyteller)
- **Role tag** (small badge next to name, e.g., "Military Advisor", "Storyteller")
- **Timestamp** (game time, right-aligned or below name, muted color)
- **Message body** (the text content, may include markdown-like formatting — bold, italic, inline code for game terms)
- **Referenced entities**: If the message mentions a tile, agent, resource, or event, those should be rendered as **interactive chips/links** — hovering shows a tooltip with details, clicking navigates to the relevant view (e.g., clicking a tile name switches to Map and focuses that tile).

**Special message types** (differentiated visually):
- **Storyteller narration**: Slightly different styling — perhaps a full-width card with a subtle background gradient, serif font for the text, to set it apart as "the voice of the world."
- **Agent-to-agent conversation**: When two agents are talking to each other (not to the player), show this as a slightly indented or grouped thread.
- **Player directives**: The player's own messages are right-aligned or highlighted with a gold left-border to distinguish them from agent chatter.
- **System events**: Resource changes, territory gains/losses, research completions — rendered as compact, styled event cards (not chat bubbles).

**Hover effects on messages**:
- Hovering a message reveals subtle action buttons: Reply, Pin, React (emoji — could be fun flavor), Bookmark.
- Hovering an agent's name shows a quick-profile tooltip.

### Bottom — Message Composer

A rich text input bar at the bottom of the chat:

- **@ Mentions**: Typing `@` triggers an autocomplete dropdown listing all agents and role groups. Selecting one tags them in the message. The backend interprets this as a directed order.
  - `@Commander Asha` — directs the message to a specific agent.
  - `@Military` — directs to all military agents.
  - `@All` — broadcast to all agents.
  - `@Storyteller` — addresses the game master directly (ask about world state, request events, etc.).
- **Placeholder text**: "Issue a directive to your nation..." (changes based on channel context).
- **Send button**: Gold accent, arrow icon. Also sends on Enter. Shift+Enter for newline.
- **Attachment/action buttons** (to the left of input): A `+` button that expands to show quick-action templates like "Declare war on...", "Establish trade with...", "Research...", "Build...". These insert a formatted directive template into the composer.

### Right Sidebar — Agent Roster

**This is the exact same `AgentRosterSidebar` component used in the Agents view.** Same layout, same data, same hover behavior, same real-time updates. The only difference is the click behavior: clicking an agent here opens a DM channel with them (instead of showing their detail card in the center panel).

This shared component ensures the player always has a consistent view of their agents' current state regardless of which tab they're on.

### Overlay Mode

When in overlay mode (pulled up while on the Map tab):
- The chat panel slides up from the bottom, covering ~50% of the screen height.
- The map remains visible and interactive behind/above it.
- A drag handle at the top of the panel allows resizing (30%–80% of screen height).
- A collapse button minimizes it back to just a thin bar at the bottom showing the latest message.

---

## Hover & Tooltip System

Implement a **global tooltip system** used across all views. Every interactive element should have hover behavior.

### Tooltip Variants

**Quick Tooltip** (small, text-only):
- Used for: buttons, icons, resource labels, small UI elements.
- Appears after 400ms hover.
- Max width 200px, dark background (`--bg-surface`), subtle border, small text.
- Positioned above/below element, avoids screen edges.

**Info Card Tooltip** (larger, structured):
- Used for: agent names, tile references in chat, resource mentions, event references.
- Appears after 400ms hover.
- Contains: title, 2–3 lines of key info, sometimes a small stat block.
- Max width 280px, card-style with sections.
- Example: hovering an agent name in chat shows their avatar, name, role, current task, and status.

**Preview Tooltip** (large, rich):
- Used for: tile references (shows mini map preview + tile stats), long event descriptions.
- Appears after 500ms hover.
- Can contain images, small data visualizations, or formatted text blocks.
- Max width 360px.

### Hover Effects on Elements

- **Buttons**: Background lightens to `--bg-hover`, border brightens. Transition 100ms.
- **Cards/panels**: Subtle lift shadow, border brightens. Transition 150ms.
- **Agent avatars**: Slight scale up (1.05), glow ring matching their department color.
- **Resource values**: The delta (±change per tick) appears/emphasizes on hover.
- **Map tiles**: (Described in Map section) Elevation + edge highlight.
- **Chat messages**: Faint background highlight, action buttons appear.
- **Trait badges**: Tooltip explaining the trait's gameplay effect.
- **Navigation tabs**: Label highlights in gold, subtle underline animation.
- **Resource Panel items**: Delta indicator emphasizes, sparkline (if present) highlights. In collapsed mode, hovering an icon shows full name + value + delta tooltip.
- **Agent Roster entries**: Row background lightens to `--bg-hover`. Info Card Tooltip appears with full agent details (task, traits, stats, location). Status dot glows slightly brighter.
- **Tile event animations on map**: Hovering a tile with an active event shows a tooltip describing the event (e.g., "Combat — Crimson Empire raiding party", "Construction — Iron Mine (34% complete)").

---

## Data Models & Backend Interface

The frontend does not manage game logic. It receives state from the backend and renders it. Define clean TypeScript interfaces for all data the frontend expects.

### WebSocket Connection

```typescript
// Connection
const ws = new WebSocket('ws://localhost:8000/ws/game/{gameId}');

// Messages FROM backend to frontend (server → client)
type ServerMessage =
  | { type: 'state_sync'; payload: FullGameState }         // Full state on connect
  | { type: 'tick'; payload: TickUpdate }                   // Every game tick
  | { type: 'event'; payload: GameEvent }                   // Narrative events
  | { type: 'chat_message'; payload: ChatMessage }          // New chat messages
  | { type: 'agent_update'; payload: AgentUpdate }          // Agent state changes
  | { type: 'tile_update'; payload: TileUpdate[] }          // Map tile changes
  | { type: 'tile_event'; payload: TileEvent }               // Tile animation events (combat, construction, trade, etc.)
  | { type: 'tile_event_end'; payload: { id: string } }      // Remove a tile event animation
  | { type: 'resource_update'; payload: ResourceState }     // Resource changes
  | { type: 'channel_update'; payload: ChannelUpdate }      // New/modified channels
  | { type: 'notification'; payload: Notification }         // Alerts & notifications

// Messages FROM frontend to backend (client → server)
type ClientMessage =
  | { type: 'directive'; payload: { text: string; channel: string; mentions: string[] } }
  | { type: 'set_speed'; payload: { speed: 0 | 1 | 2 | 3 } }
  | { type: 'tile_action'; payload: { tileId: string; action: string } }
  | { type: 'agent_directive'; payload: { agentId: string; text: string } }
```

### Core Data Types

```typescript
interface GameState {
  nationId: string;
  nationName: string;
  gameClock: { day: number; year: number; season: string; tickRate: number };
  resources: Resource[];
  tiles: TileState[];
  tileEvents: TileEvent[];      // active tile animations (combat, construction, trade routes, etc.)
  agents: AgentNode[];           // NOTE: AgentNode includes currentThought field (see Agents section)
  relationships: AgentRelationship[];
  channels: ChatChannel[];
  recentEvents: GameEvent[];
}

interface Resource {
  id: string;
  name: string;
  icon: string;          // emoji or icon identifier
  value: number;
  delta: number;         // change per tick (can be negative)
  category?: string;     // for grouping in UI
}

interface TileState {
  id: string;
  hexCoords: { q: number; r: number; s: number }; // cube coordinates
  position: { lat: number; lon: number };           // for sphere placement
  biome: string;
  biomeColor: string;
  elevation: number;
  owner: string | null;       // nation ID or null
  ownerColor: string | null;
  resources: TileResource[];
  agents: string[];           // agent IDs present on tile
  structures: Structure[];
  contested: boolean;
}

interface TileResource {
  resourceId: string;
  name: string;
  abundance: number;     // 0–1 scale
  extractionRate: number;
}

interface Structure {
  id: string;
  name: string;
  type: string;
  level: number;
  health: number;
}

interface TileEvent {
  id: string;
  tileId: string;
  eventType: 'combat' | 'construction' | 'trade_route' | 'diplomacy' | 'research' | 'unrest' | 'growth' | 'disaster';
  intensity: number;         // 0–1 scale, affects visual intensity
  duration: number;          // seconds until auto-expire (0 = indefinite, removed by backend)
  targetTileId?: string;     // for trade routes, diplomacy — the other endpoint
  label?: string;            // optional text label shown near the effect
  resourceType?: string;     // for trade routes — which resource is being traded
  startedAt: string;         // game timestamp
}

interface ChatChannel {
  id: string;
  name: string;
  category: string;
  unreadCount: number;
  lastMessage?: ChatMessage;
  isDirectMessage: boolean;
  participants?: string[];   // agent IDs for DMs
}

interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;          // agent ID, 'player', or 'storyteller'
  senderName: string;
  senderRole: string;
  senderAvatar: string;
  senderDepartment: string;
  timestamp: string;         // game time
  content: string;
  mentions: string[];        // agent IDs mentioned
  referencedEntities: EntityReference[];
  messageType: 'narrative' | 'agent_chat' | 'player_directive' | 'system_event';
  isPinned: boolean;
}

interface EntityReference {
  type: 'tile' | 'agent' | 'resource' | 'event';
  id: string;
  displayName: string;
}

interface GameEvent {
  id: string;
  timestamp: string;
  type: string;              // 'battle', 'discovery', 'trade', 'diplomacy', etc.
  title: string;
  description: string;
  involvedAgents: string[];
  involvedTiles: string[];
  impact: ResourceImpact[];
}

interface ResourceImpact {
  resourceId: string;
  change: number;
}

interface Notification {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  relatedEntity?: EntityReference;
  timestamp: string;
}
```

---

## State Management (Zustand)

```typescript
// Rough store shape — expand as needed
interface GameStore {
  // Connection
  connected: boolean;
  ws: WebSocket | null;

  // Game state
  gameClock: GameClock;
  speed: 0 | 1 | 2 | 3;
  resources: Resource[];
  tiles: Map<string, TileState>;
  tileEvents: Map<string, TileEvent>;  // active tile event animations
  agents: Map<string, AgentNode>;
  relationships: AgentRelationship[];

  // UI state
  activeTab: 'map' | 'agents' | 'chat';
  selectedTileId: string | null;
  selectedAgentId: string | null;
  activeChatChannel: string | null;
  chatOverlayOpen: boolean;
  chatOverlayHeight: number;   // percentage of screen
  resourcePanelCollapsed: boolean;

  // Chat
  channels: ChatChannel[];
  messages: Map<string, ChatMessage[]>; // channelId → messages

  // Actions
  sendDirective: (text: string, channel: string, mentions: string[]) => void;
  setSpeed: (speed: 0 | 1 | 2 | 3) => void;
  selectTile: (tileId: string | null) => void;
  selectAgent: (agentId: string | null) => void;
  switchTab: (tab: 'map' | 'agents' | 'chat') => void;
  toggleChatOverlay: () => void;
  toggleResourcePanel: () => void;
}
```

---

## File Structure

```
src/
├── main.tsx
├── App.tsx
├── index.css                          # Tailwind + CSS variables + fonts
│
├── stores/
│   ├── gameStore.ts                   # Zustand store
│   └── websocket.ts                   # WebSocket connection manager
│
├── types/
│   ├── game.ts                        # All TypeScript interfaces above
│   └── messages.ts                    # WebSocket message types
│
├── components/
│   ├── layout/
│   │   ├── TopBar.tsx                 # Clock + speed controls (no resources — those are in ResourcePanel)
│   │   ├── ResourcePanel.tsx          # Vertical left-edge resource overlay (persistent, collapsible)
│   │   ├── Navigation.tsx             # Tab switcher
│   │   └── AppShell.tsx               # Main layout wrapper
│   │
│   ├── map/
│   │   ├── MapView.tsx                # Container for 3D scene
│   │   ├── HexSphere.tsx             # Three.js hex sphere generation
│   │   ├── HexTile.tsx               # Individual tile mesh + interactions
│   │   ├── TileBorders.tsx            # Nation border line rendering
│   │   ├── TileMarkers.tsx            # Agent/structure icons on tiles
│   │   ├── TileEventAnimations.tsx    # Combat explosions, construction, trade routes, diplomacy, etc.
│   │   ├── TileDetailPanel.tsx        # Side panel on tile click
│   │   ├── TileTooltip.tsx            # Hover tooltip
│   │   └── MapControls.tsx            # Map-specific controls
│   │
│   ├── agents/
│   │   ├── AgentsView.tsx             # Full agents tab container
│   │   ├── AgentHierarchy.tsx         # Graph/tree visualization (center panel)
│   │   ├── AgentDetail.tsx            # Selected agent full detail (center panel overlay)
│   │   ├── AgentCard.tsx              # Compact agent card component (used in roster)
│   │   └── AgentTooltip.tsx           # Hover tooltip for agents
│   │
│   ├── chat/
│   │   ├── ChatView.tsx               # Full chat tab container
│   │   ├── ChatOverlay.tsx            # Overlay mode wrapper (for map tab)
│   │   ├── ChannelSidebar.tsx         # Channel list
│   │   ├── MessageFeed.tsx            # Message list rendering
│   │   ├── MessageBubble.tsx          # Individual message component
│   │   ├── MessageComposer.tsx        # Input with @ mention support
│   │   ├── MentionAutocomplete.tsx    # @ mention dropdown
│   │   └── EntityChip.tsx             # Clickable entity reference in messages
│   │
│   └── shared/
│       ├── AgentRosterSidebar.tsx     # SHARED: Discord-style agent roster (used in Agents + Chat views)
│       ├── Tooltip.tsx                # Global tooltip component
│       ├── TooltipProvider.tsx         # Context provider for tooltips
│       ├── Badge.tsx                   # Status/trait badges
│       ├── StatBar.tsx                # Horizontal stat bar
│       └── RadarChart.tsx             # Small radar chart for agent stats
│
├── hooks/
│   ├── useWebSocket.ts               # WebSocket connection hook
│   ├── useTooltip.ts                 # Tooltip positioning + delay logic
│   ├── useHexSphere.ts              # Hex sphere geometry generation
│   └── useChatScroll.ts              # Auto-scroll chat to bottom
│
└── utils/
    ├── hexMath.ts                     # Hex coordinate math utilities
    ├── sphereProjection.ts            # Lat/lon → 3D position mapping
    ├── formatters.ts                  # Number formatting, time formatting
    └── colors.ts                      # Color manipulation helpers
```

---

## Mock Data & Development Mode

Since the backend doesn't exist yet, **the entire frontend must be buildable and runnable with mock data.**

Create a `src/mocks/` directory with:
- `mockGameState.ts` — A full `GameState` object with ~200 hex tiles, 8–12 agents (each with `currentThought` populated), 6–8 channels, sample messages, a handful of active `TileEvent` entries (at least one combat, one construction, and one trade route), and agent relationships.
- `mockWebSocket.ts` — A fake WebSocket class that:
  - Sends a `state_sync` message on connection.
  - Simulates ticks every 2 seconds (at 1× speed), sending `tick`, `resource_update`, and occasional `chat_message` and `event` payloads.
  - Periodically fires `tile_event` messages (e.g., a combat event on a border tile every ~15 seconds, a construction event when the player issues a build directive, a trade route appearing between two player-owned tiles).
  - Periodically updates agent `currentThought` via `agent_update` messages (e.g., every 5–10 seconds, a random agent's thought changes to something contextually relevant).
  - Accepts `directive` messages from the frontend and responds with mock agent reactions after a short delay (the relevant agent's thought changes to reflect they received the order, and a chat message appears in the appropriate channel).
  - Simulates agent-to-agent conversations appearing in channels over time.

The app should detect when no real backend is available and fall back to mock data seamlessly. A small "DEV MODE" indicator in the corner when running with mocks.

---

## Interaction Details & Edge Cases

### Keyboard Shortcuts
- `1`, `2`, `3` — Switch tabs (Map, Agents, Chat)
- `Space` — Toggle pause
- `Escape` — Close any open panel, deselect tile/agent
- `/` — Focus chat composer
- `Tab` (in chat composer) — Accept top @ mention suggestion

### Responsive Behavior
- Primary target: desktop (1280px+).
- At smaller widths (<1024px), the Resource Panel auto-collapses to icon-only mode. Sidebars in Agents and Chat views collapse to icons-only or become toggle-able drawers.
- The 3D map should fill available space and remain performant at any aspect ratio.

### Loading States
- On initial connection, show a full-screen loading state with the game logo and a atmospheric loading animation (a hex grid building itself, or a globe slowly rotating into view).
- When waiting for backend responses to directives, show a subtle processing indicator in the chat (typing indicator dots, like Discord).

### Error States
- WebSocket disconnect: Banner at the top — "Connection lost. Reconnecting..." with automatic retry.
- Failed directive: Message appears in chat with a red error style — "Failed to send. Retry?"

### Empty States
- Agents view with no agents: "Your court is empty. As your nation grows, agents will join your cause."
- Chat channel with no messages: "No messages yet. This channel will come alive as your agents begin their work."
- Map with no territory: Center the camera on the player's starting tiles.

---

## Implementation Priority

Build in this order:

1. **Project scaffold**: Vite + React + TypeScript + Tailwind + Three.js + Zustand. Get a blank app running.
2. **App shell + navigation**: TopBar with clock/speed controls, vertical Resource Panel (left edge), tab switcher, basic routing between empty views.
3. **Map view — basic**: Get a hex sphere rendering with Three.js. Orbit controls working. Tiles colored by biome.
4. **Map view — interaction**: Hover tooltips, click-to-select, tile detail panel (slide-in from right).
5. **Map view — overlays**: Nation ownership coloring, dynamic borders, tile event animations (combat, construction, trade routes, diplomacy effects, etc.).
6. **Shared Agent Roster Sidebar**: Build the Discord-style right sidebar component (avatar, name, role, status, current thought). This is shared between Agents and Chat views — build it once as `AgentRosterSidebar.tsx`.
7. **Chat view — basic**: Channel sidebar, message feed, message composer with static mock data. Plug in the shared Agent Roster Sidebar on the right.
8. **Chat view — @ mentions**: Autocomplete dropdown, entity chips, message types (narrative, system, agent-to-agent, player directive).
9. **Agents view — basic**: Agent hierarchy/relationship graph (center panel), agent detail (overlay/panel on click). Plug in the shared Agent Roster Sidebar on the right.
10. **Chat overlay mode**: Pull-up panel on map view with drag-to-resize handle.
11. **Resource Panel polish**: Animated value counting, delta flash colors, collapse/expand toggle, sparklines (stretch goal).
12. **Mock WebSocket**: Simulated ticks, dynamic resource updates, mock tile events firing, mock agent thought/status changes, mock agent conversations appearing in channels.
13. **Speed controls + game clock**: Pause/play/speed with visual clock ticking, "PAUSED" badge.
14. **Polish**: Framer Motion transitions on tab switches and panel open/close, hover effects everywhere, loading states, error states, empty states.
15. **Real backend integration**: Replace mock WebSocket with real connection. All data shapes are already defined — this should be a clean swap.

---

## Notes for Claude Code

- **Do not use localStorage, sessionStorage, or IndexedDB.** All game state comes from the backend (or mocks during development).
- **Every piece of UI must be populated from the data models above.** Never hardcode game content (agent names, resource types, tile properties) directly in components. Always read from state.
- **The Three.js hex sphere is the hardest part.** If a pre-built hexasphere library is available and works well, use it. Otherwise, implement the geometry generation in `useHexSphere.ts`. Prioritize getting a working interactive globe over visual perfection — the geometry can be refined later.
- **Design for the data to be wrong or missing.** The backend is AI-driven and may send unexpected data. Use fallbacks, default values, and graceful degradation everywhere.
- **The chat system is the core gameplay loop.** The player spends most of their time reading agent conversations and issuing directives through chat. It must feel responsive, readable, and alive. Prioritize the chat UX.
- **The Agent Roster Sidebar is a shared component.** Build `AgentRosterSidebar.tsx` once in `components/shared/` and reuse it in both AgentsView (right side) and ChatView (right side). The only difference is click behavior — pass an `onAgentClick` callback prop. In Agents view it selects the agent for the detail panel; in Chat view it opens a DM channel.
- **Tile event animations are the map's visual heartbeat.** Without them, the map feels static and dead. Even with simple implementations (a pulsing colored glow for combat, a bouncing icon for construction), they communicate that the world is alive. Get basic versions working early; refine particle effects and arc animations later.
- **The Resource Panel is vertical and persistent.** It lives on the left edge of the screen, floating over content (not pushing it aside). It must be collapsible to icon-only mode. The animated value counting (numbers smoothly tweening to new values) is what makes the continuously ticking economy feel alive — prioritize this.
- **Tooltips are a key part of the information architecture.** The game has complex interconnected state (tiles → agents → resources → events). Tooltips and hover cards are how the player discovers connections without leaving their current context. Implement them thoroughly.
- **Use Framer Motion for all panel transitions and tab switches.** The game should feel smooth and polished, not snappy and jarring.
- **Agent `currentThought` is the key UX detail in the roster sidebar.** It's what makes the sidebar feel like a living population rather than a static list. Show it as a truncated italic line under each agent's role. Update it in real-time as the backend pushes changes. When the thought text changes, fade-transition it smoothly rather than snapping to the new text.
- **Mock data should demonstrate all features.** The mock WebSocket should periodically fire tile events (a combat event here, a construction event there), change agent thoughts/statuses, send new chat messages across channels, and update resource values — so the full frontend can be demoed without any backend at all.