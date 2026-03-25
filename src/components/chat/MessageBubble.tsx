import type { ChatMessage } from '../../types/game';
import { departmentColors } from '../../utils/colors';

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isNarrative = message.messageType === 'narrative';
  const isPlayerDirective = message.messageType === 'player_directive';
  const isSystemEvent = message.messageType === 'system_event';

  if (isSystemEvent) {
    return (
      <div className="flex items-center gap-3 py-2.5 px-4 my-1.5 rounded-md text-base" style={{
        background: 'var(--bg-surface)',
        borderLeft: '3px solid var(--accent-gold-dim)',
        color: 'var(--text-secondary)',
      }}>
        <span>{message.content}</span>
        <span className="ml-auto text-xs shrink-0" style={{ color: 'var(--text-tertiary)' }}>{message.timestamp}</span>
      </div>
    );
  }

  if (isNarrative) {
    return (
      <div className="my-4 p-5 rounded-lg" style={{
        background: 'linear-gradient(135deg, rgba(28, 30, 32, 0.8), rgba(21, 23, 24, 0.9))',
        border: '1px solid var(--border-subtle)',
      }}>
        <div className="flex items-center gap-2.5 mb-2">
          <span className="text-xl">{message.senderAvatar}</span>
          <span className="font-display text-base font-bold" style={{ color: 'var(--accent-gold)' }}>
            {message.senderName}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{message.timestamp}</span>
        </div>
        <p className="font-display text-base leading-relaxed italic" style={{ color: 'var(--text-primary)' }}>
          {message.content}
        </p>
      </div>
    );
  }

  const nameColor = departmentColors[message.senderDepartment] || 'var(--text-primary)';

  return (
    <div className={`flex gap-3 py-2.5 group hover:bg-[var(--bg-hover)] rounded-md px-3 -mx-3 transition-colors duration-100 ${isPlayerDirective ? 'flex-row-reverse' : ''}`}>
      <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-2xl" style={{
        background: 'var(--bg-surface)',
      }}>
        {message.senderAvatar}
      </div>
      <div className={`min-w-0 ${isPlayerDirective ? 'text-right' : ''}`}>
        <div className={`flex items-baseline gap-2 ${isPlayerDirective ? 'justify-end' : ''}`}>
          <span className="text-base font-bold" style={{ color: isPlayerDirective ? 'var(--accent-gold)' : nameColor }}>
            {message.senderName}
          </span>
          {message.senderRole && (
            <span className="text-xs px-2 py-0.5 rounded font-medium" style={{
              background: 'var(--bg-surface)',
              color: 'var(--text-tertiary)',
            }}>
              {message.senderRole}
            </span>
          )}
          <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{message.timestamp}</span>
        </div>
        <p className="text-base mt-1 break-words leading-relaxed" style={{
          color: 'var(--text-primary)',
          borderLeft: isPlayerDirective ? 'none' : undefined,
          borderRight: isPlayerDirective ? '3px solid var(--accent-gold)' : undefined,
          paddingRight: isPlayerDirective ? '10px' : undefined,
        }}>
          {message.content}
        </p>
      </div>
    </div>
  );
}
