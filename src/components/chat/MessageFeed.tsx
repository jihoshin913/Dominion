import { useRef, useEffect } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { MessageBubble } from './MessageBubble';

export function MessageFeed() {
  const activeChatChannel = useGameStore(s => s.activeChatChannel);
  const messages = useGameStore(s => s.messages);
  const feedRef = useRef<HTMLDivElement>(null);

  const channelMessages = messages.get(activeChatChannel) || [];

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [channelMessages.length]);

  if (channelMessages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--text-tertiary)' }}>
        <p className="text-lg text-center px-8 leading-relaxed">
          No messages yet. This channel will come alive as your agents begin their work.
        </p>
      </div>
    );
  }

  return (
    <div ref={feedRef} className="flex-1 overflow-y-auto px-5 py-3">
      {channelMessages.map(msg => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
    </div>
  );
}
