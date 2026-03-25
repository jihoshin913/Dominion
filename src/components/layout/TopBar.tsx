import { Pause, Play, ChevronsRight, Hexagon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../stores/gameStore';
import { formatGameTime } from '../../utils/formatters';

export function TopBar() {
  const gameClock = useGameStore(s => s.gameClock);
  const speed = useGameStore(s => s.speed);
  const setSpeed = useGameStore(s => s.setSpeed);

  const speeds: Array<{ value: 0 | 1 | 2 | 3; icon: React.ReactNode; label: string }> = [
    { value: 0, icon: <Pause size={16} />, label: 'Pause' },
    { value: 1, icon: <Play size={16} />, label: '1x' },
    { value: 2, icon: <ChevronsRight size={16} />, label: '2x' },
    { value: 3, icon: <><ChevronsRight size={16} /><span className="text-xs ml-0.5 font-bold">3x</span></>, label: '3x' },
  ];

  return (
    <div
      className="h-16 flex items-center justify-between px-5 shrink-0 z-30 border-b"
      style={{
        background: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Left: Branding */}
      <div className="flex items-center gap-3">
        <Hexagon size={34} style={{ color: 'var(--accent-gold)' }} strokeWidth={2} />
        <span
          className="font-display text-3xl tracking-[0.3em] uppercase"
          style={{ color: 'var(--accent-gold)', fontWeight: 700 }}
        >
          DOMINION
        </span>
      </div>

      {/* Right: Clock + Speed */}
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-3">
          <span
            className="text-lg tabular-nums font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            {formatGameTime(gameClock.day, gameClock.year, gameClock.season)}
          </span>

          <AnimatePresence>
            {speed === 0 && (
              <motion.span
                className="text-xs uppercase tracking-widest px-3 py-1 rounded font-bold animate-pulse-slow"
                style={{
                  color: 'var(--accent-gold)',
                  border: '1px solid var(--accent-gold-dim)',
                }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                PAUSED
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div
          className="flex items-center gap-1 rounded-lg p-1"
          style={{ background: 'var(--bg-surface)' }}
        >
          {speeds.map(s => (
            <button
              key={s.value}
              onClick={() => setSpeed(s.value)}
              className="flex items-center justify-center w-10 h-9 rounded-md transition-all duration-100 font-semibold"
              style={{
                background: speed === s.value ? 'var(--accent-gold-dim)' : 'transparent',
                color: speed === s.value ? 'var(--accent-gold)' : 'var(--text-secondary)',
              }}
              title={s.label}
            >
              {s.icon}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
