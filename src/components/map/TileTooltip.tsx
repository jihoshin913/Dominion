import { useEffect, useState } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { hoveredTileRef } from './HexSphere';

const nationNames: Record<string, string> = {
  aurelia: 'AURELIA (You)',
  crimson_empire: 'Crimson Empire',
  verdant_concord: 'Verdant Concord',
};

export function TileTooltip() {
  const tiles = useGameStore(s => s.tiles);
  const agents = useGameStore(s => s.agents);
  const [tooltip, setTooltip] = useState<{ id: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const ref = hoveredTileRef.current;
      if (ref) {
        setTooltip({ id: ref.id, x: ref.position.x, y: ref.position.y });
      } else {
        setTooltip(null);
      }
    }, 50);
    return () => clearInterval(interval);
  }, []);

  if (!tooltip) return null;
  const tile = tiles.get(tooltip.id);
  if (!tile) return null;

  const tileAgents = tile.agents
    .map((id: string) => agents.get(id))
    .filter(Boolean);

  return (
    <div
      className="fixed pointer-events-none z-50 px-5 py-4 rounded-lg max-w-[300px]"
      style={{
        left: tooltip.x + 14,
        top: tooltip.y - 10,
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        color: 'var(--text-primary)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
      }}
    >
      <div className="font-bold text-lg mb-1">{tile.biome}</div>
      <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
        {tile.hexCoords.q}, {tile.hexCoords.r}, {tile.hexCoords.s}
      </div>
      {tile.owner && (
        <div className="mt-2 text-base font-bold" style={{ color: tile.ownerColor || 'var(--text-secondary)' }}>
          {nationNames[tile.owner] || tile.owner}
        </div>
      )}
      {!tile.owner && tile.biome !== 'Ocean' && tile.biome !== 'Mountain' && (
        <div className="mt-2 text-sm font-medium" style={{ color: 'var(--text-tertiary)' }}>
          Unclaimed Territory
        </div>
      )}
      {tile.activity && tile.activity.type !== 'idle' && (
        <div className="mt-2 text-sm font-semibold" style={{ color: 'var(--accent-gold)' }}>
          {tile.activity.label}
        </div>
      )}
      {tile.resources.length > 0 && (
        <div className="mt-2 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          {tile.resources.map((r: any) => r.name).join(', ')}
        </div>
      )}
      {tileAgents.length > 0 && (
        <div className="mt-2 text-sm font-bold" style={{ color: 'var(--accent-gold)' }}>
          {tileAgents.map((a: any) => a!.name).join(', ')}
        </div>
      )}
    </div>
  );
}
