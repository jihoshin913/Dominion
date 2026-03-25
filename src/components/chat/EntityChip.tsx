export function EntityChip({ type, name }: { type: string; name: string }) {
  const colors: Record<string, string> = {
    tile: 'var(--accent-green)',
    agent: 'var(--accent-gold)',
    resource: 'var(--accent-blue)',
    event: 'var(--accent-purple)',
  };

  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs cursor-pointer transition-colors"
      style={{
        background: 'var(--bg-surface)',
        color: colors[type] || 'var(--text-primary)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {name}
    </span>
  );
}
