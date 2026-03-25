/**
 * Geodesic icosphere generator.
 *
 * Subdivides an icosahedron to produce triangular faces that perfectly
 * tile the sphere with zero gaps. At subdivision level 2 → 320 faces.
 */

export interface IcoFace {
  index: number;
  /** Three vertices on the unit sphere (each [x, y, z]) */
  v0: [number, number, number];
  v1: [number, number, number];
  v2: [number, number, number];
  /** Face centroid on the unit sphere */
  centroid: [number, number, number];
  /** Latitude of centroid (degrees, -90..90) */
  lat: number;
  /** Longitude of centroid (degrees, -180..180) */
  lon: number;
}

type V3 = [number, number, number];

function normalize(v: V3): V3 {
  const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  return [v[0] / len, v[1] / len, v[2] / len];
}

function midpoint(a: V3, b: V3): V3 {
  return normalize([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
}

function cartesianToLatLon(v: V3): { lat: number; lon: number } {
  const lat = Math.asin(Math.max(-1, Math.min(1, v[1]))) * (180 / Math.PI);
  const lon = Math.atan2(v[2], v[0]) * (180 / Math.PI);
  return {
    lat: parseFloat(lat.toFixed(2)),
    lon: parseFloat(lon.toFixed(2)),
  };
}

/**
 * Generate icosphere face data at the given subdivision level.
 *
 * - level 0 → 20 faces (raw icosahedron)
 * - level 1 → 80 faces
 * - level 2 → 320 faces  ← recommended
 * - level 3 → 1280 faces
 */
export function generateIcosphere(subdivisions: number = 2): IcoFace[] {
  const t = (1 + Math.sqrt(5)) / 2;

  // 12 vertices of the icosahedron (normalized onto the unit sphere)
  let vertices: V3[] = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(v => normalize(v as V3));

  // 20 triangular faces (vertex indices)
  let faces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  // Cache to avoid duplicate midpoint vertices
  const midpointCache = new Map<string, number>();

  function getMidpoint(a: number, b: number): number {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    const cached = midpointCache.get(key);
    if (cached !== undefined) return cached;
    const mp = midpoint(vertices[a], vertices[b]);
    const idx = vertices.length;
    vertices.push(mp);
    midpointCache.set(key, idx);
    return idx;
  }

  // Subdivide
  for (let s = 0; s < subdivisions; s++) {
    const newFaces: [number, number, number][] = [];
    midpointCache.clear();

    for (const [a, b, c] of faces) {
      const ab = getMidpoint(a, b);
      const bc = getMidpoint(b, c);
      const ca = getMidpoint(c, a);
      newFaces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = newFaces;
  }

  // Build output
  return faces.map(([a, b, c], index) => {
    const v0 = vertices[a];
    const v1 = vertices[b];
    const v2 = vertices[c];
    const cx = (v0[0] + v1[0] + v2[0]) / 3;
    const cy = (v0[1] + v1[1] + v2[1]) / 3;
    const cz = (v0[2] + v1[2] + v2[2]) / 3;
    const centroid = normalize([cx, cy, cz]);
    const { lat, lon } = cartesianToLatLon(centroid);
    return { index, v0, v1, v2, centroid, lat, lon };
  });
}

/** Singleton — call once and reuse. */
let _cached: IcoFace[] | null = null;
export function getIcosphereFaces(): IcoFace[] {
  if (!_cached) _cached = generateIcosphere(3);
  return _cached;
}
