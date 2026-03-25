export const biomeColors: Record<string, string> = {
  Plains: '#5a7a4a',
  Forest: '#2d5a2d',
  Mountain: '#6a6a6a',
  Desert: '#c4a35a',
  Tundra: '#a0b0b8',
  Ocean: '#1a3a5c',
  Swamp: '#3a4a2a',
  Volcanic: '#5a2a2a',
};

export const departmentColors: Record<string, string> = {
  Military: '#c9a84c',
  Economy: '#5a9a5b',
  Research: '#7a5a9a',
  Diplomacy: '#5478a8',
  Governance: '#d4cbb8',
};

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  } : { r: 0, g: 0, b: 0 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}

export function blendColors(color1: string, color2: string, ratio: number): string {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  const r = Math.round(c1.r + (c2.r - c1.r) * ratio);
  const g = Math.round(c1.g + (c2.g - c1.g) * ratio);
  const b = Math.round(c1.b + (c2.b - c1.b) * ratio);
  return rgbToHex(r, g, b);
}

export const statusColors: Record<string, string> = {
  active: '#5a9a5b',
  idle: '#6a6a6a',
  busy: '#c9a84c',
  conflict: '#a85454',
};
