import { Check, Clock, AlertTriangle, ShieldCheck } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import type { GameMember } from '@/types';

interface TeamStatusStripProps {
  members: GameMember[];
  currentUserId?: string;
}

export function TeamStatusStrip({ members, currentUserId }: TeamStatusStripProps) {
  return (
    <div className="w-full bg-surface border border-line rounded-card p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-bold uppercase tracking-wider text-ink-muted ">
          Squad Real-Time Status ({members.length})
        </span>
        <span className="text-xs text-ink-muted font-medium">
          Authoritative Sync Active
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
        {members.map((member) => {
          const isMe = member.userId === currentUserId;
          const isAnswered = member.status === 'answered';
          const isThinking = member.status === 'thinking';
          const isReady = member.status === 'ready';
          const isDisconnected = member.status === 'disconnected';

          return (
            <div
              key={member.userId}
              className={`flex items-center gap-2.5 p-2 rounded-card border transition-all ${
                isMe
                  ? 'border-primary/30 bg-info-soft ring-1 ring-primary/20'
                  : 'border-line bg-surface-muted '
              }`}
            >
              <div className="relative">
                <Avatar
                  src={member.avatar}
                  name={member.name}
                  size="sm"
                  className="w-8 h-8 rounded-input"
                />
                {member.role === 'leader' && (
                  <span
                    className="absolute -top-1 -right-1 bg-accent text-accent-on rounded-full p-0.5 shadow-sm"
                    title="Squad Leader"
                  >
                    <ShieldCheck className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <p className="text-xs font-semibold text-ink truncate">
                    {member.name}
                  </p>
                  {isMe && (
                    <span className="text-xs font-bold text-primary">
                      (You)
                    </span>
                  )}
                </div>

                <div className="mt-0.5">
                  {isAnswered && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-success ">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>Answered</span>
                    </span>
                  )}
                  {isThinking && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-text animate-pulse">
                      <Clock className="w-3 h-3" />
                      <span>Thinking...</span>
                    </span>
                  )}
                  {isReady && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-info ">
                      <Check className="w-3 h-3" />
                      <span>Ready</span>
                    </span>
                  )}
                  {isDisconnected && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-danger-text ">
                      <AlertTriangle className="w-3 h-3" />
                      <span>Offline</span>
                    </span>
                  )}
                  {member.status === 'connected' && (
                    <span className="text-xs font-medium text-ink-muted ">
                      Connected
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
