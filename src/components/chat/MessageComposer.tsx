import { useState, useRef, useCallback } from 'react';
import { Send, Plus } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { MentionAutocomplete } from './MentionAutocomplete';

export function MessageComposer() {
  const [text, setText] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const agents = useGameStore(s => s.agents);
  const activeChatChannel = useGameStore(s => s.activeChatChannel);
  const addMessage = useGameStore(s => s.addMessage);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);

    const lastAt = val.lastIndexOf('@');
    if (lastAt >= 0 && lastAt === val.length - 1 || (lastAt >= 0 && !val.substring(lastAt).includes(' '))) {
      setMentionQuery(val.substring(lastAt + 1));
      setShowMentions(true);
    } else {
      setShowMentions(false);
    }
  }, []);

  const handleMentionSelect = useCallback((name: string) => {
    const lastAt = text.lastIndexOf('@');
    const newText = text.substring(0, lastAt) + '@' + name + ' ';
    setText(newText);
    setShowMentions(false);
    inputRef.current?.focus();
  }, [text]);

  const handleSend = useCallback(() => {
    if (!text.trim()) return;

    const mentionRegex = /@(\w[\w\s]*?)(?=\s|$)/g;
    const mentions: string[] = [];
    let match;
    while ((match = mentionRegex.exec(text)) !== null) {
      mentions.push(match[1].trim());
    }

    addMessage({
      id: `msg-${Date.now()}`,
      channelId: activeChatChannel,
      senderId: 'player',
      senderName: 'You',
      senderRole: 'Sovereign',
      senderAvatar: '👑',
      senderDepartment: 'Governance',
      timestamp: 'Now',
      content: text,
      mentions,
      referencedEntities: [],
      messageType: 'player_directive',
      isPinned: false,
    });

    setText('');
  }, [text, activeChatChannel, addMessage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Tab' && showMentions) {
      e.preventDefault();
    }
  }, [handleSend, showMentions]);

  return (
    <div className="relative px-4 pb-4 pt-3 shrink-0" style={{ borderTop: '1px solid var(--border-subtle)' }}>
      {showMentions && (
        <MentionAutocomplete query={mentionQuery} onSelect={handleMentionSelect} />
      )}

      <div className="flex items-end gap-3" style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '10px',
        padding: '10px 14px',
      }}>
        <button className="shrink-0 p-1.5 rounded-md" style={{ color: 'var(--text-tertiary)' }}>
          <Plus size={20} />
        </button>

        <textarea
          ref={inputRef}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Issue a directive to your nation..."
          rows={1}
          className="flex-1 bg-transparent border-none outline-none resize-none text-base"
          style={{
            color: 'var(--text-primary)',
            minHeight: '28px',
            maxHeight: '120px',
          }}
        />

        <button
          onClick={handleSend}
          disabled={!text.trim()}
          className="shrink-0 p-2 rounded-md transition-all duration-100"
          style={{
            background: text.trim() ? 'var(--accent-gold)' : 'transparent',
            color: text.trim() ? 'var(--bg-void)' : 'var(--text-tertiary)',
          }}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
