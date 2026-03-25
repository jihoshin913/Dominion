import { useRef, useMemo, useCallback, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../stores/gameStore';
import { getIcosphereFaces } from '../../utils/icosphere';

export const hoveredTileRef = {
  current: null as { id: string; position: { x: number; y: number } } | null,
};

const SPHERE_RADIUS = 1.5;

export function HexSphere() {
  const tiles = useGameStore(s => s.tiles);
  const tileEvents = useGameStore(s => s.tileEvents);
  const selectTile = useGameStore(s => s.selectTile);
  const selectedTileId = useGameStore(s => s.selectedTileId);
  const { camera, gl } = useThree();

  const icoFaces = useMemo(() => getIcosphereFaces(), []);
  const tileArray = useMemo(() => Array.from(tiles.values()), [tiles]);

  return (
    <group>
      {tileArray.map((tile, i) => {
        const face = icoFaces[i];
        if (!face) return null;
        return (
          <IcoTileMesh
            key={tile.id}
            tile={tile}
            face={face}
            isSelected={tile.id === selectedTileId}
            hasEvent={
              tileEvents.has(tile.id) ||
              Array.from(tileEvents.values()).some(e => e.tileId === tile.id)
            }
            onSelect={() =>
              selectTile(tile.id === selectedTileId ? null : tile.id)
            }
            camera={camera}
            domElement={gl.domElement}
          />
        );
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------

interface IcoFaceData {
  v0: [number, number, number];
  v1: [number, number, number];
  v2: [number, number, number];
  centroid: [number, number, number];
}

function IcoTileMesh({
  tile,
  face,
  isSelected,
  hasEvent,
  onSelect,
  camera,
  domElement,
}: {
  tile: any;
  face: IcoFaceData;
  isSelected: boolean;
  hasEvent: boolean;
  onSelect: () => void;
  camera: THREE.Camera;
  domElement: HTMLCanvasElement;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const edgeRef = useRef<THREE.LineSegments>(null);
  const [hovered, setHovered] = useState(false);
  const targetOffset = useRef(0);
  const currentOffset = useRef(0);

  const { geometry, edgeGeo, center, normal } = useMemo(() => {
    const v0 = new THREE.Vector3(...face.v0).multiplyScalar(SPHERE_RADIUS);
    const v1 = new THREE.Vector3(...face.v1).multiplyScalar(SPHERE_RADIUS);
    const v2 = new THREE.Vector3(...face.v2).multiplyScalar(SPHERE_RADIUS);

    const c = new THREE.Vector3().addVectors(v0, v1).add(v2).divideScalar(3);
    // Tighter inset for 1280 tiles (smaller triangles need less gap)
    const shrink = 0.985;
    const s0 = new THREE.Vector3().lerpVectors(c, v0, shrink);
    const s1 = new THREE.Vector3().lerpVectors(c, v1, shrink);
    const s2 = new THREE.Vector3().lerpVectors(c, v2, shrink);

    const positions = new Float32Array([
      s0.x, s0.y, s0.z,
      s1.x, s1.y, s1.z,
      s2.x, s2.y, s2.z,
    ]);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex([0, 1, 2]);
    geo.computeVertexNormals();

    const edgePositions = new Float32Array([
      s0.x, s0.y, s0.z, s1.x, s1.y, s1.z,
      s1.x, s1.y, s1.z, s2.x, s2.y, s2.z,
      s2.x, s2.y, s2.z, s0.x, s0.y, s0.z,
    ]);
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));

    const norm = c.clone().normalize();
    return { geometry: geo, edgeGeo: eGeo, center: c, normal: norm };
  }, [face]);

  useFrame(() => {
    targetOffset.current = hovered ? 0.035 : isSelected ? 0.025 : 0;
    currentOffset.current +=
      (targetOffset.current - currentOffset.current) * 0.15;
    if (meshRef.current) {
      const off = normal.clone().multiplyScalar(currentOffset.current);
      meshRef.current.position.copy(off);
    }
    if (edgeRef.current) {
      const off = normal.clone().multiplyScalar(currentOffset.current);
      edgeRef.current.position.copy(off);
    }
  });

  // ── Color by nation and biome ──────────────────────────────────────────
  const color = useMemo(() => {
    const biome = tile.biome as string;

    // Ocean: solid opaque blue
    if (biome === 'Ocean') return '#1a4a6b';
    // Mountain: solid opaque brown
    if (biome === 'Mountain') return '#6b4a2a';

    // Owned: saturated nation color
    if (tile.owner && tile.ownerColor) {
      return tile.ownerColor;
    }

    // Unclaimed land: parchment white
    return '#d8d2c8';
  }, [tile.biome, tile.owner, tile.ownerColor]);

  const emissive = useMemo(() => {
    if (isSelected) return '#d4b054';
    if (hovered) return '#ffffff';
    return '#000000';
  }, [isSelected, hovered]);

  const emissiveIntensity = isSelected ? 0.4 : hovered ? 0.15 : 0;

  const isOcean = tile.biome === 'Ocean';
  const isMountain = tile.biome === 'Mountain';
  const isUnoccupiable = isOcean || isMountain;

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(true);
      domElement.style.cursor = isUnoccupiable ? 'default' : 'pointer';
      const screenPos = center.clone().project(camera);
      hoveredTileRef.current = {
        id: tile.id,
        position: {
          x: (screenPos.x * 0.5 + 0.5) * domElement.clientWidth,
          y: (-screenPos.y * 0.5 + 0.5) * domElement.clientHeight,
        },
      };
    },
    [camera, domElement, center, tile.id, isUnoccupiable],
  );

  const handlePointerOut = useCallback(() => {
    setHovered(false);
    domElement.style.cursor = 'default';
    hoveredTileRef.current = null;
  }, [domElement]);

  return (
    <group>
      <mesh
        ref={meshRef}
        geometry={geometry}
        onClick={e => {
          e.stopPropagation();
          if (!isUnoccupiable) onSelect();
        }}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshStandardMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          side={THREE.DoubleSide}
          roughness={isMountain ? 0.85 : isOcean ? 0.4 : 0.65}
          metalness={isMountain ? 0.1 : isOcean ? 0.15 : 0.1}
        />
      </mesh>
      <lineSegments ref={edgeRef} geometry={edgeGeo}>
        <lineBasicMaterial
          color={
            isSelected ? '#ffffff' :
            hovered ? '#888' :
            tile.owner ? tile.ownerColor || '#d4b054' :
            '#1a1a1a'
          }
          transparent
          opacity={
            isSelected ? 1.0 :
            hovered ? 0.6 :
            tile.owner ? 0.9 :
            0.15
          }
        />
      </lineSegments>
    </group>
  );
}
