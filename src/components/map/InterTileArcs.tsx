import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../stores/gameStore';
import { getIcosphereFaces } from '../../utils/icosphere';
import type { InterTileArc } from '../../types/game';

const SPHERE_RADIUS = 1.5;
const ARC_HEIGHT = 2.2; // Control point distance from origin (above sphere surface)
const ARC_SEGMENTS = 64;

export function InterTileArcs() {
  const interTileArcs = useGameStore(s => s.interTileArcs);
  const tiles = useGameStore(s => s.tiles);

  const arcs = useMemo(() => Array.from(interTileArcs.values()), [interTileArcs]);
  const icoFaces = useMemo(() => getIcosphereFaces(), []);

  // Build a lookup: tileId -> 3D position (centroid on sphere surface)
  const tilePositions = useMemo(() => {
    const map = new Map<string, THREE.Vector3>();
    const tileArray = Array.from(tiles.values());
    tileArray.forEach((tile, i) => {
      const face = icoFaces[i];
      if (!face) return;
      const c = new THREE.Vector3(
        (face.v0[0] + face.v1[0] + face.v2[0]) / 3,
        (face.v0[1] + face.v1[1] + face.v2[1]) / 3,
        (face.v0[2] + face.v1[2] + face.v2[2]) / 3,
      ).multiplyScalar(SPHERE_RADIUS);
      map.set(tile.id, c);
    });
    return map;
  }, [tiles, icoFaces]);

  return (
    <group>
      {arcs.map(arc => {
        const src = tilePositions.get(arc.sourceTileId);
        const tgt = tilePositions.get(arc.targetTileId);
        if (!src || !tgt) return null;
        return <ArcLine key={arc.id} arc={arc} source={src} target={tgt} />;
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------

function ArcLine({
  arc,
  source,
  target,
}: {
  arc: InterTileArc;
  source: THREE.Vector3;
  target: THREE.Vector3;
}) {
  const lineRef = useRef<THREE.Line>(null);
  const projectileRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const trailRef = useRef<THREE.Points>(null);

  const { curve, geometry, dashScale } = useMemo(() => {
    // Midpoint pushed outward for arc above globe
    const mid = new THREE.Vector3().addVectors(source, target).multiplyScalar(0.5);
    const dist = source.distanceTo(target);
    const heightFactor = ARC_HEIGHT + dist * 0.15; // Higher arc for longer distances
    mid.normalize().multiplyScalar(heightFactor);

    const c = new THREE.QuadraticBezierCurve3(source, mid, target);
    const points = c.getPoints(ARC_SEGMENTS);
    const geo = new THREE.BufferGeometry().setFromPoints(points);

    return { curve: c, geometry: geo, dashScale: dist };
  }, [source, target]);

  // Trail particles for bombardment
  const trailGeo = useMemo(() => {
    if (arc.type !== 'bombardment') return null;
    const count = 20;
    const positions = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [arc.type]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;

    // Animate projectile along curve
    if (projectileRef.current && curve) {
      const speed = arc.type === 'bombardment' ? 1.2 : arc.type === 'invasion' ? 0.4 : 0.6;
      const progress = (t * speed * arc.intensity) % 1;
      const pos = curve.getPointAt(progress);
      projectileRef.current.position.copy(pos);
      if (glowRef.current) glowRef.current.position.copy(pos);
    }

    // Animate trail behind projectile for bombardment
    if (trailRef.current && trailGeo && curve) {
      const speed = 1.2;
      const progress = (t * speed * arc.intensity) % 1;
      const positions = trailGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 20; i++) {
        const trailProgress = Math.max(0, progress - i * 0.015);
        const pos = curve.getPointAt(trailProgress);
        positions.setXYZ(i, pos.x, pos.y, pos.z);
      }
      positions.needsUpdate = true;
    }

    // Compute line distances for dashed material (needed once)
    if (lineRef.current && !lineRef.current.userData._distancesComputed) {
      lineRef.current.computeLineDistances();
      lineRef.current.userData._distancesComputed = true;
    }

    // Dash animation for dashed lines
    if (lineRef.current) {
      const mat = lineRef.current.material as THREE.LineDashedMaterial;
      if (mat.isLineDashedMaterial) {
        mat.dashOffset = -t * 0.5 * arc.intensity;
      }
    }
  });

  const lineWidth = getLineWidth(arc.type);
  const opacity = getOpacity(arc.type, arc.intensity);

  // Different visual styles per arc type
  switch (arc.type) {
    case 'bombardment':
      return (
        <group>
          {/* Faint trail line */}
          <line ref={lineRef as any} geometry={geometry}>
            <lineDashedMaterial
              color={arc.color}
              transparent
              opacity={opacity * 0.3}
              dashSize={0.04}
              gapSize={0.02}
            />
          </line>
          {/* Projectile */}
          <mesh ref={projectileRef}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshBasicMaterial color={arc.color} />
          </mesh>
          {/* Glow around projectile */}
          <mesh ref={glowRef}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color={arc.color} transparent opacity={0.3} />
          </mesh>
          {/* Trail particles */}
          {trailGeo && (
            <points ref={trailRef} geometry={trailGeo}>
              <pointsMaterial
                color={arc.color}
                size={0.015}
                transparent
                opacity={0.6}
                sizeAttenuation
              />
            </points>
          )}
        </group>
      );

    case 'invasion':
      return (
        <group>
          {/* Thick dashed marching line */}
          <line ref={lineRef as any} geometry={geometry}>
            <lineDashedMaterial
              color={arc.color}
              transparent
              opacity={opacity}
              dashSize={0.06}
              gapSize={0.03}
            />
          </line>
          {/* Moving indicator */}
          <mesh ref={projectileRef}>
            <coneGeometry args={[0.02, 0.05, 6]} />
            <meshBasicMaterial color={arc.color} />
          </mesh>
        </group>
      );

    case 'trade_route':
      return (
        <group>
          {/* Steady thin line */}
          <line geometry={geometry}>
            <lineBasicMaterial
              color={arc.color}
              transparent
              opacity={opacity}
            />
          </line>
          {/* Small moving cargo dot */}
          <mesh ref={projectileRef}>
            <boxGeometry args={[0.015, 0.015, 0.015]} />
            <meshBasicMaterial color={arc.color} />
          </mesh>
        </group>
      );

    case 'scouting_mission':
      return (
        <group>
          {/* Thin dashed blue line */}
          <line ref={lineRef as any} geometry={geometry}>
            <lineDashedMaterial
              color={arc.color}
              transparent
              opacity={opacity}
              dashSize={0.03}
              gapSize={0.04}
            />
          </line>
          {/* Small scout dot */}
          <mesh ref={projectileRef}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color={arc.color} />
          </mesh>
        </group>
      );

    case 'reinforcement':
      return (
        <group>
          {/* Gold animated line */}
          <line ref={lineRef as any} geometry={geometry}>
            <lineDashedMaterial
              color={arc.color}
              transparent
              opacity={opacity}
              dashSize={0.05}
              gapSize={0.02}
            />
          </line>
          {/* Moving reinforcement marker */}
          <mesh ref={projectileRef}>
            <octahedronGeometry args={[0.018]} />
            <meshBasicMaterial color={arc.color} />
          </mesh>
        </group>
      );

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------

function getLineWidth(type: string): number {
  switch (type) {
    case 'bombardment': return 2;
    case 'invasion': return 3;
    case 'trade_route': return 1;
    case 'scouting_mission': return 1;
    case 'reinforcement': return 2;
    default: return 1;
  }
}

function getOpacity(type: string, intensity: number): number {
  const base = {
    bombardment: 0.8,
    invasion: 0.7,
    trade_route: 0.5,
    scouting_mission: 0.4,
    reinforcement: 0.6,
  }[type] ?? 0.5;
  return base * intensity;
}
