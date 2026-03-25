import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { formatNumber, formatDelta } from '../../utils/formatters';

function AnimatedNumber({ value, flash }: { value: number; flash: 'green' | 'red' | null }) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);

  useEffect(() => {
    if (value === prevValue.current) return;
    const start = prevValue.current;
    const diff = value - start;
    const startTime = performance.now();
    const duration = 300;

    const animate = (time: number) => {
      const progress = Math.min((time - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(start + diff * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
    prevValue.current = value;
  }, [value]);

  return (
    <span
      className="tabular-nums text-2xl font-bold transition-colors duration-300"
      style={{
        color: flash === 'green' ? 'var(--accent-green)' :
               flash === 'red' ? 'var(--accent-red)' :
               'var(--text-primary)',
      }}
    >
      {formatNumber(displayValue)}
    </span>
  );
}

function ResourceItem({ resource, collapsed }: {
  resource: { id: string; name: string; icon: string; value: number; delta: number };
  collapsed: boolean;
}) {
  const [flash, setFlash] = useState<'green' | 'red' | null>(null);
  const prevDelta = useRef(resource.delta);

  useEffect(() => {
    if (resource.delta !== prevDelta.current) {
      setFlash(resource.delta >= 0 ? 'green' : 'red');
      const timer = setTimeout(() => setFlash(null), 600);
      prevDelta.current = resource.delta;
      return () => clearTimeout(timer);
    }
  }, [resource.delta]);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-3 group relative" title={`${resource.name}: ${formatNumber(resource.value)}`}>
        <span className="text-2xl">{resource.icon}</span>
        <span className="text-xs tabular-nums mt-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {formatNumber(resource.value)}
        </span>
      </div>
    );
  }

  return (
    <motion.div
      className="px-4 py-3 rounded-md transition-colors duration-150"
      style={{ background: 'transparent' }}
      whileHover={{ backgroundColor: 'var(--bg-hover)' }}
      layout
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10, height: 0 }}
    >
      <div className="flex items-center gap-2.5">
        <span className="text-2xl">{resource.icon}</span>
        <span className="text-sm uppercase tracking-widest font-bold" style={{ color: 'var(--text-secondary)' }}>
          {resource.name}
        </span>
      </div>
      <div className="mt-1 flex items-baseline gap-2.5">
        <AnimatedNumber value={resource.value} flash={flash} />
        <span
          className="text-sm tabular-nums font-bold"
          style={{ color: resource.delta >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}
        >
          {formatDelta(resource.delta)}
        </span>
      </div>
    </motion.div>
  );
}

export function ResourcePanel() {
  const resources = useGameStore(s => s.resources);
  const collapsed = useGameStore(s => s.resourcePanelCollapsed);
  const togglePanel = useGameStore(s => s.toggleResourcePanel);

  return (
    <motion.div
      className="shrink-0 flex flex-col border-r h-full"
      style={{
        background: 'rgba(21, 23, 24, 0.95)',
        backdropFilter: 'blur(12px)',
        borderColor: 'var(--border-subtle)',
      }}
      animate={{ width: collapsed ? 60 : 220 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <div className="flex-1 overflow-y-auto py-2">
        <AnimatePresence mode="popLayout">
          {resources.map(r => (
            <ResourceItem key={r.id} resource={r} collapsed={collapsed} />
          ))}
        </AnimatePresence>
      </div>

      <button
        onClick={togglePanel}
        className="flex items-center justify-center h-10 border-t transition-colors duration-100"
        style={{
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>
    </motion.div>
  );
}
