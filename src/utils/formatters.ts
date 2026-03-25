export function formatGameTime(day: number, year: number, season: string): string {
  return `Day ${day}, Year ${year} — ${season}`;
}

export function formatNumber(n: number): string {
  if (Math.abs(n) >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function formatDelta(delta: number): string {
  const sign = delta >= 0 ? '+' : '';
  return `${sign}${delta}/tick`;
}

export function formatTimestamp(timestamp: string): string {
  return timestamp;
}
