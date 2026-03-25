import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { statusColors, departmentColors } from '../../utils/colors';
import type { AgentNode, AgentRelationship } from '../../types/game';

interface Props {
  onSelectAgent: (agentId: string) => void;
}

interface NodePosition {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function AgentHierarchy({ onSelectAgent }: Props) {
  const agents = useGameStore(s => s.agents);
  const relationships = useGameStore(s => s.relationships);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const positionsRef = useRef<Map<string, NodePosition>>(new Map());
  const [hoveredAgent, setHoveredAgent] = useState<string | null>(null);
  const animFrameRef = useRef<number>(0);

  const agentArray = useMemo(() => Array.from(agents.values()), [agents]);

  // Initialize positions
  useEffect(() => {
    const positions = positionsRef.current;
    agentArray.forEach((agent, i) => {
      if (!positions.has(agent.id)) {
        const angle = (Math.PI * 2 * i) / agentArray.length;
        const radius = 150 + Math.random() * 50;
        positions.set(agent.id, {
          x: 400 + Math.cos(angle) * radius,
          y: 300 + Math.sin(angle) * radius,
          vx: 0,
          vy: 0,
        });
      }
    });
  }, [agentArray]);

  // Force simulation + render
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = container.clientWidth * dpr;
      canvas.height = container.clientHeight * dpr;
      canvas.style.width = container.clientWidth + 'px';
      canvas.style.height = container.clientHeight + 'px';
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const positions = positionsRef.current;
    const w = () => container.clientWidth;
    const h = () => container.clientHeight;
    const centerX = () => w() / 2;
    const centerY = () => h() / 2;

    const tick = () => {
      const cx = centerX();
      const cy = centerY();

      // Force simulation
      agentArray.forEach(agent => {
        const pos = positions.get(agent.id);
        if (!pos) return;

        pos.vx += (cx - pos.x) * 0.001;
        pos.vy += (cy - pos.y) * 0.001;

        agentArray.forEach(other => {
          if (other.id === agent.id) return;
          const opos = positions.get(other.id);
          if (!opos) return;
          const dx = pos.x - opos.x;
          const dy = pos.y - opos.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 140) {
            const force = (140 - dist) * 0.02;
            pos.vx += (dx / dist) * force;
            pos.vy += (dy / dist) * force;
          }
        });

        relationships.forEach(rel => {
          if (rel.from !== agent.id && rel.to !== agent.id) return;
          const otherId = rel.from === agent.id ? rel.to : rel.from;
          const opos = positions.get(otherId);
          if (!opos) return;
          const dx = opos.x - pos.x;
          const dy = opos.y - pos.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const targetDist = 160;
          const force = (dist - targetDist) * 0.003 * rel.strength;
          pos.vx += (dx / dist) * force;
          pos.vy += (dy / dist) * force;
        });

        pos.vx *= 0.92;
        pos.vy *= 0.92;
        pos.x += pos.vx;
        pos.y += pos.vy;

        pos.x = Math.max(50, Math.min(w() - 50, pos.x));
        pos.y = Math.max(50, Math.min(h() - 50, pos.y));
      });

      // Draw
      ctx.clearRect(0, 0, w(), h());

      // Draw edges
      relationships.forEach(rel => {
        const from = positions.get(rel.from);
        const to = positions.get(rel.to);
        if (!from || !to) return;

        const isHighlighted = hoveredAgent === rel.from || hoveredAgent === rel.to;

        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);

        const edgeColors: Record<string, string> = {
          reports_to: '#6a6a6a',
          allied: '#6090c0',
          conflicting: '#c06060',
          communicating: '#d4b054',
        };

        ctx.strokeStyle = edgeColors[rel.type] || '#6a6a6a';
        ctx.globalAlpha = isHighlighted ? 0.8 : (hoveredAgent ? 0.1 : 0.3);
        ctx.lineWidth = isHighlighted ? 3 : 1.5;

        if (rel.type === 'communicating') {
          ctx.setLineDash([6, 4]);
        } else {
          ctx.setLineDash([]);
        }

        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      });

      // Draw nodes
      agentArray.forEach(agent => {
        const pos = positions.get(agent.id);
        if (!pos) return;

        const isHovered = hoveredAgent === agent.id;
        const isConnected = hoveredAgent && relationships.some(
          r => (r.from === hoveredAgent && r.to === agent.id) || (r.to === hoveredAgent && r.from === agent.id)
        );
        const dimmed = hoveredAgent && !isHovered && !isConnected;

        ctx.globalAlpha = dimmed ? 0.2 : 1;

        // Node circle - bigger
        const radius = isHovered ? 30 : 26;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#1c1e20';
        ctx.fill();
        ctx.strokeStyle = departmentColors[agent.department] || '#6a6a6a';
        ctx.lineWidth = isHovered ? 3 : 2.5;
        ctx.stroke();

        // Status ring
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = statusColors[agent.status] || '#6a6a6a';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Avatar emoji - bigger
        ctx.font = `${isHovered ? 24 : 20}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#e0d8c8';
        ctx.fillText(agent.avatar, pos.x, pos.y);

        // Name label - bigger and bolder
        ctx.font = `bold ${isHovered ? 14 : 12}px 'JetBrains Mono', monospace`;
        ctx.fillStyle = '#e0d8c8';
        ctx.fillText(agent.name, pos.x, pos.y + radius + 16);

        ctx.globalAlpha = 1;
      });

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [agentArray, relationships, hoveredAgent]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const agent of agentArray) {
      const pos = positionsRef.current.get(agent.id);
      if (!pos) continue;
      const dx = x - pos.x;
      const dy = y - pos.y;
      if (dx * dx + dy * dy < 900) {
        onSelectAgent(agent.id);
        return;
      }
    }
  }, [agentArray, onSelectAgent]);

  const handleCanvasMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let found: string | null = null;
    for (const agent of agentArray) {
      const pos = positionsRef.current.get(agent.id);
      if (!pos) continue;
      const dx = x - pos.x;
      const dy = y - pos.y;
      if (dx * dx + dy * dy < 900) {
        found = agent.id;
        break;
      }
    }

    canvas.style.cursor = found ? 'pointer' : 'default';
    setHoveredAgent(found);
  }, [agentArray]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onMouseLeave={() => setHoveredAgent(null)}
      />

      {/* Legend - bigger */}
      <div
        className="absolute bottom-5 left-5 flex gap-5 px-4 py-2.5 rounded-lg text-xs font-semibold"
        style={{ background: 'rgba(14, 16, 17, 0.85)', border: '1px solid var(--border-subtle)' }}
      >
        {[
          { type: 'reports_to', color: '#6a6a6a', label: 'Reports to' },
          { type: 'allied', color: '#6090c0', label: 'Allied' },
          { type: 'conflicting', color: '#c06060', label: 'Conflicting' },
          { type: 'communicating', color: '#d4b054', label: 'Communicating' },
        ].map(item => (
          <div key={item.type} className="flex items-center gap-2">
            <div className="w-5 h-0.5 rounded" style={{ background: item.color }} />
            <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
