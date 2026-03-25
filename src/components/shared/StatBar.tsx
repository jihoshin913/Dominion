interface StatBarProps {
  label: string;
  value: number;
  maxValue?: number;
  color?: string;
}

export function StatBar({ label, value, maxValue = 100, color = 'var(--accent-gold)' }: StatBarProps) {
  const pct = Math.min(100, (value / maxValue) * 100);

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs w-24 shrink-0 truncate font-semibold capitalize" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </span>
      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface)' }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <span className="text-xs tabular-nums w-10 text-right font-bold" style={{ color: 'var(--text-secondary)' }}>
        {value}
      </span>
    </div>
  );
}
