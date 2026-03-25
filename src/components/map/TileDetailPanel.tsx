import { motion } from 'framer-motion';
import { X, Shield, Pickaxe, Users, Crosshair, Zap } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';

const activityColors: Record<string, string> = {
  mining: 'var(--accent-gold)',
  constructing: '#FFB74D',
  being_invaded: '#FF4444',
  scouting: '#42A5F5',
  fortifying: '#90A4AE',
  trading: '#4CAF50',
  bombardment: '#FF6644',
  idle: 'var(--text-tertiary)',
};

const activityLabels: Record<string, string> = {
  mining: 'Mining',
  constructing: 'Construction',
  being_invaded: 'Under Attack',
  scouting: 'Scouting',
  fortifying: 'Fortifying',
  trading: 'Trade Active',
  bombardment: 'Bombardment',
  idle: 'Idle',
};

export function TileDetailPanel() {
  const selectedTileId = useGameStore(s => s.selectedTileId);
  const tiles = useGameStore(s => s.tiles);
  const agents = useGameStore(s => s.agents);
  const selectTile = useGameStore(s => s.selectTile);

  const tile = selectedTileId ? tiles.get(selectedTileId) : null;
  if (!tile) return null;

  const tileAgents = tile.agents
    .map((id: string) => agents.get(id))
    .filter(Boolean);

  const isUnoccupiable = tile.biome === 'Ocean' || tile.biome === 'Mountain';

  return (
    <motion.div
      className="absolute right-0 top-0 bottom-0 w-[380px] overflow-y-auto z-20"
      style={{
        background: 'var(--bg-panel)',
        borderLeft: '1px solid var(--border-subtle)',
      }}
      initial={{ x: 380 }}
      animate={{ x: 0 }}
      exit={{ x: 380 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {/* Header */}
      <div
        className="p-5 border-b flex items-center justify-between"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h3 className="font-display text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {tile.biome}
          </h3>
          <span className="text-base font-medium" style={{ color: 'var(--text-secondary)' }}>
            ({tile.hexCoords.q}, {tile.hexCoords.r}, {tile.hexCoords.s})
          </span>
        </div>
        <button
          onClick={() => selectTile(null)}
          className="p-2 rounded transition-colors"
          style={{ color: 'var(--text-secondary)' }}
        >
          <X size={20} />
        </button>
      </div>

      {/* Ownership */}
      <Section icon={<Shield size={16} />} title="Ownership">
        {tile.owner ? (
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full shrink-0"
              style={{ background: tile.ownerColor || 'var(--text-primary)' }}
            />
            <span className="text-lg font-bold" style={{ color: tile.ownerColor || 'var(--text-primary)' }}>
              {tile.owner === 'aurelia' ? 'AURELIA (Your Nation)' :
               tile.owner === 'crimson_empire' ? 'Crimson Empire' :
               tile.owner === 'verdant_concord' ? 'Verdant Concord' :
               tile.owner}
            </span>
          </div>
        ) : (
          <span style={{ color: 'var(--text-tertiary)' }}>
            {isUnoccupiable ? 'Unoccupiable' : 'Unclaimed Territory'}
          </span>
        )}
        {tile.contested && (
          <span className="ml-2 text-xs px-2 py-1 rounded font-bold" style={{ background: 'var(--accent-red)', color: '#fff' }}>
            Contested
          </span>
        )}
      </Section>

      {/* Current Activity */}
      <Section icon={<Zap size={16} />} title="Current Activity">
        {tile.activity && tile.activity.type !== 'idle' ? (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-xs px-2.5 py-1 rounded-md font-bold uppercase tracking-wider"
                style={{
                  background: activityColors[tile.activity.type] || 'var(--bg-surface)',
                  color: tile.activity.type === 'being_invaded' || tile.activity.type === 'bombardment' ? '#fff' : 'var(--bg-void)',
                }}
              >
                {activityLabels[tile.activity.type] || tile.activity.type}
              </span>
            </div>
            <p className="text-base font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              {tile.activity.label}
            </p>
            {tile.activity.progress !== undefined && (
              <div className="mb-2">
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>Progress</span>
                  <span className="font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {tile.activity.progress}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface)' }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: activityColors[tile.activity.type] || 'var(--accent-gold)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${tile.activity.progress}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
              </div>
            )}
            <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              Started: {tile.activity.startedAt}
            </div>
          </div>
        ) : (
          <p className="text-base" style={{ color: 'var(--text-tertiary)' }}>
            {isUnoccupiable ? 'This terrain cannot be occupied or developed.' : 'No active operations on this tile.'}
          </p>
        )}
      </Section>

      {/* Resources */}
      {tile.resources.length > 0 && (
        <Section icon={<Pickaxe size={16} />} title="Resources">
          {tile.resources.map((r: any) => (
            <div key={r.resourceId} className="flex justify-between items-center py-1.5">
              <span className="font-medium">{r.name}</span>
              <span className="text-sm tabular-nums font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {Math.round(r.abundance * 100)}% | +{r.extractionRate}/tick
              </span>
            </div>
          ))}
        </Section>
      )}

      {/* Structures */}
      {tile.structures.length > 0 && (
        <Section icon={<Crosshair size={16} />} title="Structures">
          {tile.structures.map((s: any) => (
            <div key={s.id} className="flex justify-between items-center py-1.5">
              <span className="font-medium">{s.name} (Lv.{s.level})</span>
              <span className="text-sm tabular-nums font-semibold" style={{ color: 'var(--text-secondary)' }}>
                HP: {s.health}%
              </span>
            </div>
          ))}
        </Section>
      )}

      {/* Agents */}
      {tileAgents.length > 0 && (
        <Section icon={<Users size={16} />} title="Agents">
          {tileAgents.map((a: any) => a && (
            <div key={a.id} className="flex items-center gap-3 py-1.5">
              <span className="text-xl">{a.avatar}</span>
              <div>
                <div className="text-sm font-bold">{a.name}</div>
                <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{a.role}</div>
              </div>
            </div>
          ))}
        </Section>
      )}
    </motion.div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="p-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="flex items-center gap-2.5 mb-3">
        <span style={{ color: 'var(--accent-gold)' }}>{icon}</span>
        <span className="text-sm uppercase tracking-widest font-bold" style={{ color: 'var(--text-secondary)' }}>
          {title}
        </span>
      </div>
      <div className="text-base">{children}</div>
    </div>
  );
}
