interface BadgeProps {
  label: string;
  color?: string;
  variant?: 'filled' | 'outline';
}

export function Badge({ label, color = 'var(--accent-gold)', variant = 'outline' }: BadgeProps) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold"
      style={{
        background: variant === 'filled' ? color : 'transparent',
        color: variant === 'filled' ? 'var(--bg-void)' : color,
        border: `1px solid ${color}`,
      }}
    >
      {label}
    </span>
  );
}
