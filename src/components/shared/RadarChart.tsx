interface RadarChartProps {
  stats: Record<string, number>;
  size?: number;
  maxValue?: number;
}

export function RadarChart({ stats, size = 140, maxValue = 100 }: RadarChartProps) {
  const entries = Object.entries(stats);
  const n = entries.length;
  if (n < 3) return null;

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 20;

  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / n - Math.PI / 2;
    const dist = (value / maxValue) * r;
    return {
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
    };
  };

  const dataPoints = entries.map(([, val], i) => getPoint(i, val));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  return (
    <svg width={size} height={size} className="mx-auto">
      {/* Grid rings */}
      {[0.25, 0.5, 0.75, 1].map(scale => (
        <polygon
          key={scale}
          points={entries.map((_, i) => {
            const p = getPoint(i, maxValue * scale);
            return `${p.x},${p.y}`;
          }).join(' ')}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth={0.5}
        />
      ))}

      {/* Axis lines */}
      {entries.map((_, i) => {
        const p = getPoint(i, maxValue);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="var(--border-subtle)" strokeWidth={0.5} />;
      })}

      {/* Data polygon */}
      <path d={dataPath} fill="rgba(201, 168, 76, 0.15)" stroke="var(--accent-gold)" strokeWidth={1.5} />

      {/* Data points */}
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="var(--accent-gold)" />
      ))}

      {/* Labels */}
      {entries.map(([label], i) => {
        const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
        const labelR = r + 14;
        const x = cx + Math.cos(angle) * labelR;
        const y = cy + Math.sin(angle) * labelR;
        return (
          <text
            key={i}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={9}
            fill="var(--text-secondary)"
            fontFamily="var(--font-body)"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}
