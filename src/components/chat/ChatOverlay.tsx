import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { GripHorizontal, Minimize2 } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { MessageFeed } from './MessageFeed';
import { MessageComposer } from './MessageComposer';

export function ChatOverlay() {
  const chatOverlayHeight = useGameStore(s => s.chatOverlayHeight);
  const setChatOverlayHeight = useGameStore(s => s.setChatOverlayHeight);
  const toggleChatOverlay = useGameStore(s => s.toggleChatOverlay);
  const [dragging, setDragging] = useState(false);

  const handleDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(true);
    const startY = e.clientY;
    const startHeight = chatOverlayHeight;

    const onMove = (moveEvent: MouseEvent) => {
      const delta = startY - moveEvent.clientY;
      const vh = window.innerHeight;
      const newHeight = Math.min(80, Math.max(20, startHeight + (delta / vh) * 100));
      setChatOverlayHeight(newHeight);
    };
    const onUp = () => {
      setDragging(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [chatOverlayHeight, setChatOverlayHeight]);

  return (
    <motion.div
      className="absolute left-0 right-0 bottom-0 z-30 flex flex-col"
      style={{
        height: `${chatOverlayHeight}%`,
        background: 'var(--bg-panel)',
        borderTop: '2px solid var(--border-subtle)',
      }}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {/* Drag handle */}
      <div
        className="flex items-center justify-center h-8 cursor-row-resize shrink-0"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
        onMouseDown={handleDrag}
      >
        <GripHorizontal size={18} style={{ color: 'var(--text-tertiary)' }} />
        <button
          onClick={toggleChatOverlay}
          className="absolute right-3 p-1.5"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Minimize2 size={16} />
        </button>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <MessageFeed />
        <MessageComposer />
      </div>
    </motion.div>
  );
}
