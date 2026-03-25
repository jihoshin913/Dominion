import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { useGameStore } from '../../stores/gameStore';
import { HexSphere } from './HexSphere';
import { TileEventAnimations } from './TileEventAnimations';
import { InterTileArcs } from './InterTileArcs';
import { TileDetailPanel } from './TileDetailPanel';
import { TileTooltip } from './TileTooltip';
import { MessageSquare } from 'lucide-react';

export function MapView() {
  const selectedTileId = useGameStore(s => s.selectedTileId);
  const chatOverlayOpen = useGameStore(s => s.chatOverlayOpen);
  const toggleChatOverlay = useGameStore(s => s.toggleChatOverlay);

  return (
    <div className="w-full h-full relative">
      <Canvas camera={{ position: [0, 0, 4], fov: 50 }} gl={{ antialias: true }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 3, 5]} intensity={0.9} />
        <directionalLight position={[-5, -3, -5]} intensity={0.35} />
        <Suspense fallback={null}>
          <HexSphere />
          <TileEventAnimations />
          <InterTileArcs />
        </Suspense>
        <OrbitControls
          enablePan={false}
          minDistance={2}
          maxDistance={8}
          rotateSpeed={0.5}
          zoomSpeed={0.8}
          enableDamping
          dampingFactor={0.05}
        />
        <Stars radius={50} depth={50} count={1000} factor={2} saturation={0} fade speed={0.5} />
      </Canvas>

      <TileTooltip />

      {selectedTileId && <TileDetailPanel />}

      {/* Chat overlay toggle button */}
      <button
        onClick={toggleChatOverlay}
        className="absolute bottom-5 right-5 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 z-10"
        style={{
          background: chatOverlayOpen ? 'var(--accent-gold)' : 'var(--bg-surface)',
          color: chatOverlayOpen ? 'var(--bg-void)' : 'var(--text-primary)',
          border: '2px solid var(--border-subtle)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        }}
        title="Toggle Chat (overlay)"
      >
        <MessageSquare size={22} />
      </button>
    </div>
  );
}
