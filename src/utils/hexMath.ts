// Cube coordinate helpers for hexagonal grid
export interface CubeCoord {
  q: number;
  r: number;
  s: number;
}

export function cubeDistance(a: CubeCoord, b: CubeCoord): number {
  return Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.s - b.s));
}

export function cubeNeighbors(coord: CubeCoord): CubeCoord[] {
  const directions = [
    { q: 1, r: -1, s: 0 }, { q: 1, r: 0, s: -1 }, { q: 0, r: 1, s: -1 },
    { q: -1, r: 1, s: 0 }, { q: -1, r: 0, s: 1 }, { q: 0, r: -1, s: 1 },
  ];
  return directions.map(d => ({ q: coord.q + d.q, r: coord.r + d.r, s: coord.s + d.s }));
}

export function cubeToKey(coord: CubeCoord): string {
  return `${coord.q},${coord.r},${coord.s}`;
}
