import type {
  GameState,
  Resource,
  TileState,
  TileEvent,
  AgentNode,
  AgentRelationship,
  ChatChannel,
  ChatMessage,
  GameEvent,
  InterTileArc,
  TileActivity,
} from '../types/game';
import { getIcosphereFaces } from '../utils/icosphere';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Derive cube-hex coords from a sequential index (spiral-ish layout). */
function indexToHex(i: number): { q: number; r: number; s: number } {
  if (i === 0) return { q: 0, r: 0, s: 0 };
  let ring = 1;
  let idx = 1;
  while (idx + 6 * ring <= i) {
    idx += 6 * ring;
    ring++;
  }
  const side = Math.floor((i - idx) / ring);
  const offset = (i - idx) % ring;
  const dirs: [number, number][] = [
    [1, -1], [0, -1], [-1, 0],
    [-1, 1], [0, 1], [1, 0],
  ];
  const startQ = 0 + ring * 1;
  const startR = 0 - ring * 0;
  let q = startQ;
  let r = startR - ring;
  for (let s = 0; s < side; s++) {
    q += dirs[s][0] * ring;
    r += dirs[s][1] * ring;
  }
  q += dirs[side][0] * offset;
  r += dirs[side][1] * offset;
  return { q, r, s: -q - r };
}

type BiomeEntry = { name: string; color: string };

// ── Geographic terrain helpers ─────────────────────────────────────────────

function latLonToVec(lat: number, lon: number): [number, number, number] {
  const phi = (90 - lat) * Math.PI / 180;
  const theta = lon * Math.PI / 180;
  return [
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta),
  ];
}

function angDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const a = latLonToVec(lat1, lon1);
  const b = latLonToVec(lat2, lon2);
  const dot = a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  return Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI;
}

// Ocean basins: [center_lat, center_lon, radius_degrees]
// Oceans form large contiguous bodies across the globe
const OCEAN_BASINS: [number, number, number][] = [
  [0,   -155,  62],   // Pacific Ocean (center)
  [10,   175,  30],   // Western Pacific / Coral Sea
  [0,    -28,  40],   // Atlantic Ocean
  [-15,   72,  38],   // Indian Ocean
  [80,     0,  20],   // Arctic Ocean
  [-80,    0,  18],   // Antarctic Ocean
];

// Mountain ranges: each is an array of [lat, lon] waypoints plus a corridor width in degrees
const MOUNTAIN_RANGES: { pts: [number, number][]; w: number }[] = [
  // Andes — western spine of South America
  { pts: [[-52,-68],[-38,-69],[-22,-67],[-5,-77],[8,-76]], w: 5 },
  // Rocky Mountains / Western Cordillera — western North America
  { pts: [[30,-114],[42,-115],[52,-119],[62,-140]], w: 5 },
  // Appalachians — eastern North America (narrower)
  { pts: [[35,-82],[42,-74],[47,-70]], w: 3 },
  // Alps + Carpathians
  { pts: [[44,7],[46,14],[48,22],[46,30]], w: 4 },
  // Caucasus
  { pts: [[42,38],[43,45]], w: 4 },
  // Himalayas + Tibetan Plateau
  { pts: [[28,72],[30,82],[32,90],[33,98]], w: 7 },
  // East African Rift Highlands
  { pts: [[-2,33],[5,37],[10,38]], w: 4 },
  // Atlas Mountains — NW Africa
  { pts: [[30,-6],[34,1],[37,8]], w: 4 },
  // Ural Mountains — Russia
  { pts: [[50,58],[58,59],[66,62]], w: 3 },
];

function minDistToRange(lat: number, lon: number, pts: [number, number][]): number {
  // Sample many points along the range polyline and return the minimum angular distance
  let minDist = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    // Sample 8 intermediate points per segment for smooth corridors
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const iLat = pts[i][0] + t * (pts[i+1][0] - pts[i][0]);
      const iLon = pts[i][1] + t * (pts[i+1][1] - pts[i][1]);
      const d = angDeg(lat, lon, iLat, iLon);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

function isOceanTile(lat: number, lon: number): boolean {
  for (const [clat, clon, r] of OCEAN_BASINS) {
    if (angDeg(lat, lon, clat, clon) < r) return true;
  }
  return false;
}

function isMountainTile(lat: number, lon: number): boolean {
  for (const range of MOUNTAIN_RANGES) {
    if (minDistToRange(lat, lon, range.pts) < range.w) return true;
  }
  return false;
}

function biomeFromGeo(lat: number, lon: number): BiomeEntry {
  if (isOceanTile(lat, lon)) return { name: 'Ocean', color: '#1a4a6b' };
  if (isMountainTile(lat, lon)) return { name: 'Mountain', color: '#6b4a2a' };

  const absLat = Math.abs(lat);
  if (absLat > 68) return { name: 'Tundra', color: '#B0C4DE' };
  if (absLat > 52) return { name: 'Forest', color: '#2E7D32' };
  if (absLat < 15) return { name: 'Desert', color: '#EDC9AF' };
  if (absLat < 28) return { name: 'Savanna', color: '#A0B040' };
  return { name: 'Plains', color: '#8BC34A' };
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return s / 2147483647;
  };
}

// ---------------------------------------------------------------------------
// Main factory
// ---------------------------------------------------------------------------

export function createMockGameState(): GameState & { recentMessages: ChatMessage[] } {
  const rand = seededRandom(42);

  // ── Resources ──────────────────────────────────────────────────────────
  const resources: Resource[] = [
    { id: 'gold',       name: 'Gold',       icon: '●', value: 12400, delta: 320,  category: 'currency' },
    { id: 'wood',       name: 'Wood',       icon: '▲', value: 8700,  delta: 150,  category: 'material' },
    { id: 'metal',      name: 'Metal',      icon: '◆', value: 4300,  delta: -40,  category: 'material' },
    { id: 'food',       name: 'Food',       icon: '■', value: 9600,  delta: 210,  category: 'material' },
    { id: 'stone',      name: 'Stone',      icon: '⬟', value: 5100,  delta: 80,   category: 'material' },
    { id: 'population', name: 'Population', icon: '♦', value: 14200, delta: 45,   category: 'demographic' },
    { id: 'influence',  name: 'Influence',  icon: '✦', value: 2750,  delta: 12,   category: 'political' },
  ];

  // ── Tiles (geodesic icosphere level 3 = 1280 faces) ───────────────────
  const icoFaces = getIcosphereFaces();

  const tileResourcePool = ['gold', 'wood', 'metal', 'food', 'stone'];

  // Build all tiles first as unclaimed, then assign 1 tile per nation
  const tiles: TileState[] = icoFaces.map((face, i) => {
    const elevation = parseFloat((0.1 + rand() * 0.9).toFixed(2));
    const biome = biomeFromGeo(face.lat, face.lon);
    const hex = indexToHex(i);

    // Tile resources (1-3 random, not for ocean/mountain)
    const rCount = (biome.name === 'Ocean' || biome.name === 'Mountain') ? 0 : 1 + Math.floor(rand() * 3);
    const tileRes = Array.from({ length: rCount }, () => {
      const rid = tileResourcePool[Math.floor(rand() * tileResourcePool.length)];
      return {
        resourceId: rid,
        name: rid.charAt(0).toUpperCase() + rid.slice(1),
        abundance: parseFloat((rand() * 100).toFixed(1)),
        extractionRate: parseFloat((rand() * 5).toFixed(2)),
      };
    });

    return {
      id: `tile-${i}`,
      hexCoords: hex,
      position: { lat: face.lat, lon: face.lon },
      biome: biome.name,
      biomeColor: biome.color,
      elevation,
      owner: null as string | null,
      ownerColor: null as string | null,
      resources: tileRes,
      agents: [] as string[],
      structures: [] as any[],
      contested: false,
      activity: undefined as TileActivity | undefined,
    };
  });

  // Each nation gets exactly 1 starting tile (on habitable land)
  const habitableTiles = tiles.filter(t => t.biome !== 'Ocean' && t.biome !== 'Mountain');

  // Pick geographically spread tiles on known land masses
  // Aurelia — central/northern Europe (above Alps, away from Atlantic)
  const aureliaTile = habitableTiles.find(t =>
    t.position.lat > 48 && t.position.lat < 62 &&
    t.position.lon > 8 && t.position.lon < 40
  );
  // Crimson Empire — eastern Asia (east of Himalayas, away from Pacific)
  const crimsonTile = habitableTiles.find(t =>
    t.position.lat > 22 && t.position.lat < 38 &&
    t.position.lon > 100 && t.position.lon < 125
  );
  // Verdant Concord — southern Africa (below Sahara, above Antarctic)
  const verdantTile = habitableTiles.find(t =>
    t.position.lat < -15 && t.position.lat > -38 &&
    t.position.lon > 18 && t.position.lon < 42
  );

  if (aureliaTile) {
    aureliaTile.owner = 'aurelia';
    aureliaTile.ownerColor = '#d4b054';
    aureliaTile.structures = [{ id: 'struct-capital-a', name: 'Capital City', type: 'governance', level: 3, health: 100 }];
    aureliaTile.activity = { type: 'constructing', label: 'Expanding the capital — Phase 1', progress: 15, startedAt: '1126-03-22T08:00:00Z' };
  }
  if (crimsonTile) {
    crimsonTile.owner = 'crimson_empire';
    crimsonTile.ownerColor = '#EF5350';
    crimsonTile.structures = [{ id: 'struct-capital-c', name: 'Crimson Fortress', type: 'military', level: 3, health: 100 }];
    crimsonTile.activity = { type: 'fortifying', label: 'Reinforcing fortress walls', progress: 60, startedAt: '1126-03-23T06:00:00Z' };
  }
  if (verdantTile) {
    verdantTile.owner = 'verdant_concord';
    verdantTile.ownerColor = '#4CAF50';
    verdantTile.structures = [{ id: 'struct-capital-v', name: 'Grove Sanctum', type: 'economic', level: 2, health: 100 }];
    verdantTile.activity = { type: 'mining', label: 'Harvesting ancient timber', progress: 40, startedAt: '1126-03-21T12:00:00Z' };
  }

  // ── Agents ─────────────────────────────────────────────────────────────
  const agents: AgentNode[] = [
    {
      id: 'agent-commander',
      name: 'General Theron Vex',
      role: 'Supreme Commander',
      department: 'Military',
      status: 'active',
      traits: ['Aggressive', 'Strategic', 'Decisive'],
      avatar: '⚔',
      currentTask: 'Coordinating northern front defensive line',
      currentThought: 'The Crimson advance at Thornfield is a feint. Their real thrust will come from the eastern marshes — I need to reposition the 3rd Legion before dawn.',
      position: { tileId: 'tile-5' },
      stats: { 'Military Skill': 92, 'Diplomacy': 34, 'Loyalty': 88, 'Intelligence': 79 },
      recentActions: [
        { id: 'act-c1', timestamp: '1126-03-24T06:00:00Z', description: 'Ordered fortification of the Thornfield border' },
        { id: 'act-c2', timestamp: '1126-03-23T18:30:00Z', description: 'Dispatched scouts to eastern marshlands' },
        { id: 'act-c3', timestamp: '1126-03-23T10:00:00Z', description: 'Reviewed siege equipment inventory' },
        { id: 'act-c4', timestamp: '1126-03-22T14:00:00Z', description: 'Promoted Captain Mira to field commander' },
      ],
    },
    {
      id: 'agent-captain',
      name: 'Captain Lyssa Mira',
      role: 'Field Commander',
      department: 'Military',
      status: 'busy',
      traits: ['Loyal', 'Courageous', 'Tactical'],
      avatar: '🛡',
      currentTask: 'Leading patrol along contested tiles',
      currentThought: 'The garrison at tile-90 is stretched thin. If the Crimson vanguard pushes tonight we will need reinforcements from the capital within two turns.',
      position: { tileId: 'tile-90' },
      stats: { 'Military Skill': 78, 'Diplomacy': 45, 'Loyalty': 95, 'Intelligence': 62 },
      recentActions: [
        { id: 'act-m1', timestamp: '1126-03-24T05:00:00Z', description: 'Reinforced garrison at tile-90 with 200 militia' },
        { id: 'act-m2', timestamp: '1126-03-23T22:00:00Z', description: 'Captured Crimson scout near the border' },
        { id: 'act-m3', timestamp: '1126-03-23T12:00:00Z', description: 'Trained new recruits in formation tactics' },
      ],
    },
    {
      id: 'agent-treasurer',
      name: 'Lord Aldric Wren',
      role: 'Royal Treasurer',
      department: 'Economy',
      status: 'active',
      traits: ['Meticulous', 'Conservative', 'Shrewd'],
      avatar: '📊',
      currentTask: 'Auditing trade route profits from the southern corridor',
      currentThought: 'The war economy is bleeding us dry — 320 gold per day barely covers military wages. I must find new revenue before the treasury falls below reserve thresholds.',
      position: { tileId: 'tile-0' },
      stats: { 'Military Skill': 12, 'Diplomacy': 60, 'Loyalty': 82, 'Intelligence': 91 },
      recentActions: [
        { id: 'act-t1', timestamp: '1126-03-24T07:00:00Z', description: 'Approved new tax levy on southern provinces' },
        { id: 'act-t2', timestamp: '1126-03-23T16:00:00Z', description: 'Negotiated bulk metal purchase from free city of Karn' },
        { id: 'act-t3', timestamp: '1126-03-23T09:00:00Z', description: 'Filed quarterly resource consumption report' },
        { id: 'act-t4', timestamp: '1126-03-22T20:00:00Z', description: 'Suspended funding for non-essential construction projects' },
        { id: 'act-t5', timestamp: '1126-03-22T11:00:00Z', description: 'Met with merchant guild representatives' },
      ],
    },
    {
      id: 'agent-merchant',
      name: 'Selene Corro',
      role: 'Trade Envoy',
      department: 'Economy',
      status: 'active',
      traits: ['Charismatic', 'Resourceful', 'Ambitious'],
      avatar: '💰',
      currentTask: 'Establishing trade route with neutral port city',
      currentThought: 'The free city of Karn is willing to trade metal for food at a 1:3 ratio. It is not ideal, but our forges run cold without their iron — I should push for 1:2.5.',
      position: { tileId: 'tile-15' },
      stats: { 'Military Skill': 18, 'Diplomacy': 85, 'Loyalty': 64, 'Intelligence': 77 },
      recentActions: [
        { id: 'act-se1', timestamp: '1126-03-24T04:00:00Z', description: 'Opened negotiations with Karn iron merchants' },
        { id: 'act-se2', timestamp: '1126-03-23T14:00:00Z', description: 'Mapped new coastal trade route avoiding pirate waters' },
        { id: 'act-se3', timestamp: '1126-03-22T19:00:00Z', description: 'Secured grain shipment for southern garrison' },
      ],
    },
    {
      id: 'agent-scientist',
      name: 'Archmage Isolde Fenn',
      role: 'Chief Researcher',
      department: 'Research',
      status: 'busy',
      traits: ['Brilliant', 'Eccentric', 'Obsessive'],
      avatar: '🔬',
      currentTask: 'Developing improved siege engine blueprints',
      currentThought: 'The crystalline resonance frequency is the key. If I can attune the focusing lens to 47.3 kHz, the range of our siege projectors will double — General Vex will want to hear this.',
      position: { tileId: 'tile-3' },
      stats: { 'Military Skill': 25, 'Diplomacy': 28, 'Loyalty': 71, 'Intelligence': 98 },
      recentActions: [
        { id: 'act-sc1', timestamp: '1126-03-24T03:00:00Z', description: 'Completed prototype of enhanced focusing lens' },
        { id: 'act-sc2', timestamp: '1126-03-23T20:00:00Z', description: 'Analyzed Crimson Empire weapon fragments' },
        { id: 'act-sc3', timestamp: '1126-03-23T08:00:00Z', description: 'Published findings on crystalline resonance theory' },
        { id: 'act-sc4', timestamp: '1126-03-22T15:00:00Z', description: 'Requested additional research funding from treasury' },
      ],
    },
    {
      id: 'agent-scholar',
      name: 'Dorian Hale',
      role: 'Arcane Scholar',
      department: 'Research',
      status: 'idle',
      traits: ['Methodical', 'Curious', 'Patient'],
      avatar: '📜',
      currentTask: null,
      currentThought: 'The ancient texts from the Sunken Archives mention a "Sphere of Dominion" that could reshape territorial boundaries. If the legends are even half true, we must investigate.',
      position: { tileId: 'tile-3' },
      stats: { 'Military Skill': 8, 'Diplomacy': 42, 'Loyalty': 88, 'Intelligence': 85 },
      recentActions: [
        { id: 'act-d1', timestamp: '1126-03-23T17:00:00Z', description: 'Translated recovered Crimson cipher documents' },
        { id: 'act-d2', timestamp: '1126-03-22T10:00:00Z', description: 'Catalogued artifacts from the Sunken Archives expedition' },
        { id: 'act-d3', timestamp: '1126-03-21T14:00:00Z', description: 'Submitted research proposal on ancient boundary magic' },
      ],
    },
    {
      id: 'agent-diplomat',
      name: 'Ambassador Elara Thane',
      role: 'Chief Diplomat',
      department: 'Diplomacy',
      status: 'active',
      traits: ['Eloquent', 'Perceptive', 'Pragmatic'],
      avatar: '🕊',
      currentTask: 'Drafting ceasefire proposal to present to Crimson emissaries',
      currentThought: 'Crimson Empress Veyra is proud but not foolish. A ceasefire that lets her save face — perhaps framed as a "seasonal armistice" — could buy us the time Isolde needs to finish her research.',
      position: { tileId: 'tile-0' },
      stats: { 'Military Skill': 15, 'Diplomacy': 96, 'Loyalty': 75, 'Intelligence': 88 },
      recentActions: [
        { id: 'act-e1', timestamp: '1126-03-24T08:00:00Z', description: 'Sent preliminary ceasefire terms to Crimson courier' },
        { id: 'act-e2', timestamp: '1126-03-23T19:00:00Z', description: 'Briefed the Sovereign on diplomatic options' },
        { id: 'act-e3', timestamp: '1126-03-23T11:00:00Z', description: 'Met with neutral city-state representatives' },
        { id: 'act-e4', timestamp: '1126-03-22T16:00:00Z', description: 'Intercepted Crimson diplomatic communication' },
      ],
    },
    {
      id: 'agent-spymaster',
      name: 'Whisper',
      role: 'Spymaster',
      department: 'Diplomacy',
      status: 'active',
      traits: ['Secretive', 'Ruthless', 'Observant'],
      avatar: '🗡',
      currentTask: 'Running counter-intelligence operations in border provinces',
      currentThought: 'Three of my informants in the Crimson court have gone silent. Either their network is compromised or Veyra is tightening her inner circle. Either way, dangerous.',
      position: { tileId: 'tile-10' },
      stats: { 'Military Skill': 55, 'Diplomacy': 70, 'Loyalty': 58, 'Intelligence': 94 },
      recentActions: [
        { id: 'act-w1', timestamp: '1126-03-24T02:00:00Z', description: 'Planted disinformation about troop movements' },
        { id: 'act-w2', timestamp: '1126-03-23T21:00:00Z', description: 'Extracted an operative from Crimson capital' },
        { id: 'act-w3', timestamp: '1126-03-23T06:00:00Z', description: 'Decoded intercepted Crimson military orders' },
      ],
    },
    {
      id: 'agent-governor',
      name: 'Chancellor Orin Blackwood',
      role: 'Chancellor',
      department: 'Governance',
      status: 'active',
      traits: ['Authoritative', 'Diplomatic', 'Visionary'],
      avatar: '👑',
      currentTask: 'Overseeing reconstruction of western farmlands',
      currentThought: 'The people grow weary of war rationing. If I can show visible progress — rebuilt farms, full granaries — it will hold morale steady through winter. I need Lord Wren to release the stone reserves.',
      position: { tileId: 'tile-0' },
      stats: { 'Military Skill': 35, 'Diplomacy': 80, 'Loyalty': 90, 'Intelligence': 76 },
      recentActions: [
        { id: 'act-o1', timestamp: '1126-03-24T07:30:00Z', description: 'Issued decree to prioritize farmland reconstruction' },
        { id: 'act-o2', timestamp: '1126-03-23T15:00:00Z', description: 'Addressed citizen assembly on the state of the war' },
        { id: 'act-o3', timestamp: '1126-03-23T07:00:00Z', description: 'Approved emergency food distribution in affected regions' },
        { id: 'act-o4', timestamp: '1126-03-22T18:00:00Z', description: 'Convened council session on border security' },
      ],
    },
    {
      id: 'agent-steward',
      name: 'Petra Voss',
      role: 'Provincial Steward',
      department: 'Governance',
      status: 'busy',
      traits: ['Efficient', 'Compassionate', 'Firm'],
      avatar: '🏛',
      currentTask: 'Managing refugee settlement in tile-50 region',
      currentThought: 'Twelve hundred refugees arrived from the contested border this week alone. We have shelter for eight hundred. I need to commandeer the old barracks before disease sets in.',
      position: { tileId: 'tile-50' },
      stats: { 'Military Skill': 20, 'Diplomacy': 65, 'Loyalty': 92, 'Intelligence': 70 },
      recentActions: [
        { id: 'act-p1', timestamp: '1126-03-24T06:30:00Z', description: 'Opened old military barracks as temporary refugee shelters' },
        { id: 'act-p2', timestamp: '1126-03-23T13:00:00Z', description: 'Distributed emergency food rations' },
        { id: 'act-p3', timestamp: '1126-03-22T09:00:00Z', description: 'Filed petition for additional construction materials' },
      ],
    },
  ];

  // Assign agents to tiles
  agents.forEach((a) => {
    if (a.position) {
      const tile = tiles.find((t) => t.id === a.position!.tileId);
      if (tile) tile.agents.push(a.id);
    }
  });

  // ── Relationships (hierarchy + dynamics) ───────────────────────────────
  const relationships: AgentRelationship[] = [
    { from: 'agent-commander', to: 'agent-governor', type: 'reports_to', strength: 0.9, description: 'Military answers to the Chancellor' },
    { from: 'agent-treasurer', to: 'agent-governor', type: 'reports_to', strength: 0.85, description: 'Treasury answers to the Chancellor' },
    { from: 'agent-diplomat', to: 'agent-governor', type: 'reports_to', strength: 0.8, description: 'Diplomatic corps answers to the Chancellor' },
    { from: 'agent-scientist', to: 'agent-governor', type: 'reports_to', strength: 0.7, description: 'Research division answers to the Chancellor' },
    { from: 'agent-steward', to: 'agent-governor', type: 'reports_to', strength: 0.95, description: 'Provincial administration under Chancellor' },
    { from: 'agent-captain', to: 'agent-commander', type: 'reports_to', strength: 0.92, description: 'Field command reports to Supreme Commander' },
    { from: 'agent-merchant', to: 'agent-treasurer', type: 'reports_to', strength: 0.75, description: 'Trade envoy reports to Treasurer' },
    { from: 'agent-scholar', to: 'agent-scientist', type: 'reports_to', strength: 0.88, description: 'Scholar works under the Archmage' },
    { from: 'agent-spymaster', to: 'agent-diplomat', type: 'reports_to', strength: 0.6, description: 'Spymaster nominally under Diplomacy but operates independently' },
    { from: 'agent-commander', to: 'agent-scientist', type: 'allied', strength: 0.7, description: 'Military values Research breakthroughs' },
    { from: 'agent-treasurer', to: 'agent-commander', type: 'conflicting', strength: 0.55, description: 'Treasury constantly at odds with Military spending' },
    { from: 'agent-diplomat', to: 'agent-commander', type: 'conflicting', strength: 0.45, description: 'Diplomat pushes for peace while General pushes for decisive action' },
    { from: 'agent-spymaster', to: 'agent-commander', type: 'communicating', strength: 0.65, description: 'Intelligence sharing on Crimson movements' },
    { from: 'agent-merchant', to: 'agent-diplomat', type: 'allied', strength: 0.72, description: 'Trade and diplomacy work hand-in-hand with neutral states' },
    { from: 'agent-steward', to: 'agent-treasurer', type: 'communicating', strength: 0.68, description: 'Steward requests funds for refugee crisis' },
  ];

  // ── Chat Messages ──────────────────────────────────────────────────────
  const allMessages: ChatMessage[] = [
    {
      id: 'msg-1', channelId: 'throne-room', senderId: 'agent-governor', senderName: 'Chancellor Orin Blackwood',
      senderRole: 'Chancellor', senderAvatar: '👑', senderDepartment: 'Governance',
      timestamp: '1126-03-24T06:00:00Z',
      content: 'Good morning, council. I want status reports from every department by midday. The Sovereign demands an update on the Crimson situation.',
      mentions: [], referencedEntities: [], messageType: 'agent_chat', isPinned: true,
    },
    {
      id: 'msg-2', channelId: 'throne-room', senderId: 'agent-commander', senderName: 'General Theron Vex',
      senderRole: 'Supreme Commander', senderAvatar: '⚔', senderDepartment: 'Military',
      timestamp: '1126-03-24T06:15:00Z',
      content: 'Northern border is holding, but barely. I have moved the 3rd Legion to reinforce the eastern marshes. Expect a Crimson probe within 48 hours.',
      mentions: ['agent-governor'], referencedEntities: [{ type: 'tile', id: 'tile-90', displayName: 'Thornfield Border' }], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-3', channelId: 'throne-room', senderId: 'agent-diplomat', senderName: 'Ambassador Elara Thane',
      senderRole: 'Chief Diplomat', senderAvatar: '🕊', senderDepartment: 'Diplomacy',
      timestamp: '1126-03-24T06:20:00Z',
      content: 'I have sent preliminary ceasefire terms through back-channels. Empress Veyra has not rejected them outright — which is encouraging. We may have a narrow window.',
      mentions: ['agent-governor', 'agent-commander'], referencedEntities: [], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-4', channelId: 'throne-room', senderId: 'agent-treasurer', senderName: 'Lord Aldric Wren',
      senderRole: 'Royal Treasurer', senderAvatar: '📊', senderDepartment: 'Economy',
      timestamp: '1126-03-24T06:35:00Z',
      content: 'The treasury can sustain current military spending for approximately 38 days. After that, we face difficult choices. I strongly recommend the ceasefire path.',
      mentions: ['agent-commander', 'agent-diplomat'], referencedEntities: [{ type: 'resource', id: 'gold', displayName: 'Gold Reserves' }], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-5', channelId: 'alerts', senderId: 'system', senderName: 'System',
      senderRole: 'Alert System', senderAvatar: '🔔', senderDepartment: 'System',
      timestamp: '1126-03-24T05:30:00Z',
      content: 'BORDER ALERT: Crimson Empire troop movement detected near tile-100. Estimated force: 1,200 infantry, 200 cavalry.',
      mentions: ['agent-commander', 'agent-captain'], referencedEntities: [{ type: 'tile', id: 'tile-100', displayName: 'Eastern March' }], messageType: 'system_event', isPinned: true,
    },
    {
      id: 'msg-6', channelId: 'alerts', senderId: 'system', senderName: 'System',
      senderRole: 'Alert System', senderAvatar: '🔔', senderDepartment: 'System',
      timestamp: '1126-03-24T04:00:00Z',
      content: 'TRADE: New trade route established between tile-15 and neutral port. Expected +80 gold/day.',
      mentions: ['agent-merchant'], referencedEntities: [{ type: 'tile', id: 'tile-15', displayName: 'Southern Harbor' }], messageType: 'system_event', isPinned: false,
    },
    {
      id: 'msg-7', channelId: 'alerts', senderId: 'system', senderName: 'System',
      senderRole: 'Alert System', senderAvatar: '🔔', senderDepartment: 'System',
      timestamp: '1126-03-23T22:00:00Z',
      content: 'CONSTRUCTION: Watchtower at tile-80 completed. Border visibility improved.',
      mentions: [], referencedEntities: [{ type: 'tile', id: 'tile-80', displayName: 'Western Ridge' }], messageType: 'system_event', isPinned: false,
    },
    {
      id: 'msg-8', channelId: 'military', senderId: 'agent-commander', senderName: 'General Theron Vex',
      senderRole: 'Supreme Commander', senderAvatar: '⚔', senderDepartment: 'Military',
      timestamp: '1126-03-24T05:45:00Z',
      content: 'Captain Mira — what is the condition of the garrison at Thornfield? Can they hold for 24 hours without reinforcement?',
      mentions: ['agent-captain'], referencedEntities: [{ type: 'tile', id: 'tile-90', displayName: 'Thornfield' }], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-9', channelId: 'military', senderId: 'agent-captain', senderName: 'Captain Lyssa Mira',
      senderRole: 'Field Commander', senderAvatar: '🛡', senderDepartment: 'Military',
      timestamp: '1126-03-24T05:50:00Z',
      content: 'We have 600 defenders and the walls are intact. We can hold 24 hours — maybe 36 if the scouts are right about enemy numbers. Morale is steady but supply lines need attention.',
      mentions: ['agent-commander'], referencedEntities: [{ type: 'tile', id: 'tile-90', displayName: 'Thornfield Garrison' }], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-10', channelId: 'military', senderId: 'agent-commander', senderName: 'General Theron Vex',
      senderRole: 'Supreme Commander', senderAvatar: '⚔', senderDepartment: 'Military',
      timestamp: '1126-03-24T06:00:00Z',
      content: 'Good. I am routing the 3rd Legion east through the forest — they will arrive in 20 hours. Hold the line, Captain.',
      mentions: ['agent-captain'], referencedEntities: [], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-11', channelId: 'economy', senderId: 'agent-treasurer', senderName: 'Lord Aldric Wren',
      senderRole: 'Royal Treasurer', senderAvatar: '📊', senderDepartment: 'Economy',
      timestamp: '1126-03-24T07:00:00Z',
      content: 'Selene, what is the status of the Karn trade negotiations? We are hemorrhaging metal reserves.',
      mentions: ['agent-merchant'], referencedEntities: [{ type: 'resource', id: 'metal', displayName: 'Metal' }], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-12', channelId: 'economy', senderId: 'agent-merchant', senderName: 'Selene Corro',
      senderRole: 'Trade Envoy', senderAvatar: '💰', senderDepartment: 'Economy',
      timestamp: '1126-03-24T07:10:00Z',
      content: 'Karn is offering iron at 3 food per unit. I think I can negotiate down to 2.5 if we guarantee a six-month contract. Should I commit?',
      mentions: ['agent-treasurer'], referencedEntities: [{ type: 'resource', id: 'food', displayName: 'Food' }, { type: 'resource', id: 'metal', displayName: 'Metal' }], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-13', channelId: 'economy', senderId: 'agent-treasurer', senderName: 'Lord Aldric Wren',
      senderRole: 'Royal Treasurer', senderAvatar: '📊', senderDepartment: 'Economy',
      timestamp: '1126-03-24T07:15:00Z',
      content: 'Commit. Our food surplus can absorb it. We cannot afford to let the forges go cold with Crimson on our doorstep.',
      mentions: ['agent-merchant'], referencedEntities: [], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-14', channelId: 'research', senderId: 'agent-scientist', senderName: 'Archmage Isolde Fenn',
      senderRole: 'Chief Researcher', senderAvatar: '🔬', senderDepartment: 'Research',
      timestamp: '1126-03-24T03:30:00Z',
      content: 'BREAKTHROUGH! The crystalline resonance at 47.3 kHz amplifies siege projector range by 1.8x. Dorian, I need you to verify my calculations before I report to the General.',
      mentions: ['agent-scholar'], referencedEntities: [], messageType: 'agent_chat', isPinned: true,
    },
    {
      id: 'msg-15', channelId: 'research', senderId: 'agent-scholar', senderName: 'Dorian Hale',
      senderRole: 'Arcane Scholar', senderAvatar: '📜', senderDepartment: 'Research',
      timestamp: '1126-03-24T04:15:00Z',
      content: 'Calculations verified, Archmage. The resonance is stable at that frequency. However, I noticed something curious in the Sunken Archive texts — there are references to similar resonance patterns in ancient boundary wards.',
      mentions: ['agent-scientist'], referencedEntities: [], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-16', channelId: 'diplomacy', senderId: 'agent-diplomat', senderName: 'Ambassador Elara Thane',
      senderRole: 'Chief Diplomat', senderAvatar: '🕊', senderDepartment: 'Diplomacy',
      timestamp: '1126-03-24T08:00:00Z',
      content: 'Whisper — I need everything you have on Empress Veyra\'s current advisors. If the ceasefire talks move forward, I need to know who in her court supports peace.',
      mentions: ['agent-spymaster'], referencedEntities: [], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-17', channelId: 'diplomacy', senderId: 'agent-spymaster', senderName: 'Whisper',
      senderRole: 'Spymaster', senderAvatar: '🗡', senderDepartment: 'Diplomacy',
      timestamp: '1126-03-24T08:10:00Z',
      content: 'Her war minister, General Kael, is the primary hawk. But her finance minister is reportedly panicking over their own treasury situation. That is your leverage, Ambassador.',
      mentions: ['agent-diplomat'], referencedEntities: [], messageType: 'agent_chat', isPinned: false,
    },
    {
      id: 'msg-18', channelId: 'diplomacy', senderId: 'agent-spymaster', senderName: 'Whisper',
      senderRole: 'Spymaster', senderAvatar: '🗡', senderDepartment: 'Diplomacy',
      timestamp: '1126-03-24T08:12:00Z',
      content: 'One more thing — three of my informants have gone dark. I suspect a purge in the Crimson court. Be cautious with any back-channel communication. They may be feeding us false signals.',
      mentions: ['agent-diplomat'], referencedEntities: [], messageType: 'agent_chat', isPinned: false,
    },
  ];

  // ── Chat Channels ──────────────────────────────────────────────────────
  const channelDefs: Omit<ChatChannel, 'lastMessage'>[] = [
    { id: 'throne-room', name: 'Throne Room',    category: 'General',     unreadCount: 2, isDirectMessage: false },
    { id: 'alerts',      name: 'Alerts',         category: 'General',     unreadCount: 1, isDirectMessage: false },
    { id: 'military',    name: 'Military',        category: 'Departments', unreadCount: 0, isDirectMessage: false },
    { id: 'economy',     name: 'Economy',         category: 'Departments', unreadCount: 3, isDirectMessage: false },
    { id: 'research',    name: 'Research',         category: 'Departments', unreadCount: 1, isDirectMessage: false },
    { id: 'diplomacy',   name: 'Diplomacy',       category: 'Departments', unreadCount: 2, isDirectMessage: false },
  ];

  const channels: ChatChannel[] = channelDefs.map((ch) => {
    const msgs = allMessages.filter((m) => m.channelId === ch.id);
    const last = msgs.length > 0 ? msgs[msgs.length - 1] : undefined;
    return { ...ch, lastMessage: last } as ChatChannel;
  });

  // ── Tile Events (none — no random glowing orbs) ─────────────────────────
  const tileEvents: TileEvent[] = [];

  // ── Recent Game Events ─────────────────────────────────────────────────
  const recentEvents: GameEvent[] = [
    {
      id: 'gevt-1',
      timestamp: '1126-03-24T05:30:00Z',
      type: 'military',
      title: 'Crimson Troop Movement Detected',
      description: 'Scouts report a significant Crimson Empire force massing near the eastern march. Estimated strength: 1,400 troops.',
      involvedAgents: ['agent-commander', 'agent-captain'],
      involvedTiles: ['tile-100', 'tile-101'],
      impact: [{ resourceId: 'influence', change: -15 }],
    },
    {
      id: 'gevt-2',
      timestamp: '1126-03-24T04:00:00Z',
      type: 'economy',
      title: 'New Trade Route Opened',
      description: 'Trade envoy Selene Corro established a new iron trade route with the free city of Karn, securing vital metal supplies.',
      involvedAgents: ['agent-merchant'],
      involvedTiles: ['tile-15'],
      impact: [{ resourceId: 'metal', change: 80 }, { resourceId: 'food', change: -120 }],
    },
    {
      id: 'gevt-3',
      timestamp: '1126-03-24T03:30:00Z',
      type: 'research',
      title: 'Siege Projector Breakthrough',
      description: 'Archmage Fenn achieved a major breakthrough in crystalline resonance that could nearly double siege projector range.',
      involvedAgents: ['agent-scientist', 'agent-scholar'],
      involvedTiles: ['tile-3'],
      impact: [{ resourceId: 'influence', change: 25 }],
    },
    {
      id: 'gevt-4',
      timestamp: '1126-03-23T22:00:00Z',
      type: 'construction',
      title: 'Western Ridge Watchtower Complete',
      description: 'A new watchtower at the Western Ridge provides improved visibility over the contested borderlands.',
      involvedAgents: ['agent-steward'],
      involvedTiles: ['tile-80'],
      impact: [{ resourceId: 'stone', change: -200 }, { resourceId: 'influence', change: 10 }],
    },
    {
      id: 'gevt-5',
      timestamp: '1126-03-23T19:00:00Z',
      type: 'diplomacy',
      title: 'Ceasefire Proposal Drafted',
      description: 'Ambassador Thane prepared a "seasonal armistice" proposal designed to give the Crimson Empress a face-saving path to peace.',
      involvedAgents: ['agent-diplomat', 'agent-governor'],
      involvedTiles: [],
      impact: [{ resourceId: 'influence', change: 20 }],
    },
  ];

  // ── Inter-Tile Arcs (mock interactions between the 3 nation tiles) ──────
  const interTileArcs: InterTileArc[] = [];

  if (aureliaTile && crimsonTile) {
    // Scouting: Aurelia scouting Crimson
    interTileArcs.push({
      id: 'arc-scout-1',
      type: 'scouting_mission',
      sourceTileId: aureliaTile.id,
      targetTileId: crimsonTile.id,
      color: '#42A5F5',
      intensity: 0.5,
      startedAt: '1126-03-24T02:00:00Z',
      duration: 36,
      label: 'Shadow Recon Operation',
    });
    // Bombardment: Crimson firing at Aurelia
    interTileArcs.push({
      id: 'arc-bombard-1',
      type: 'bombardment',
      sourceTileId: crimsonTile.id,
      targetTileId: aureliaTile.id,
      color: '#FF4444',
      intensity: 0.9,
      startedAt: '1126-03-24T05:00:00Z',
      duration: 24,
      label: 'Crimson Siege Bombardment',
    });
  }

  if (aureliaTile && verdantTile) {
    // Trade route: Aurelia to Verdant
    interTileArcs.push({
      id: 'arc-trade-1',
      type: 'trade_route',
      sourceTileId: aureliaTile.id,
      targetTileId: verdantTile.id,
      color: '#4CAF50',
      intensity: 0.5,
      startedAt: '1126-03-21T12:00:00Z',
      duration: 168,
      label: 'Southern Iron Exchange',
    });
  }

  // ── Assemble GameState ─────────────────────────────────────────────────
  return {
    nationId: 'aurelia',
    nationName: 'Aurelia',
    gameClock: {
      day: 83,
      year: 1126,
      season: 'Spring',
      tickRate: 1,
    },
    resources,
    tiles,
    tileEvents,
    agents,
    relationships,
    channels,
    recentEvents,
    interTileArcs,
    recentMessages: allMessages,
  };
}
