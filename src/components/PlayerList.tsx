/**
 * 参加者一覧
 */

import { cn } from '@/lib/utils';
import type { PlayerInfo } from '@/server/types';
import { User, Trophy, Wifi, WifiOff } from 'lucide-react';

interface PlayerListProps {
  players: PlayerInfo[];
  compact?: boolean;
  showConnectionStatus?: boolean;
  className?: string;
}

export function PlayerList({
  players,
  compact = false,
  showConnectionStatus = true,
  className,
}: PlayerListProps) {
  if (compact) {
    return (
      <div className={cn('flex flex-wrap gap-2', className)}>
        {players.map((player, index) => (
          <div
            key={index}
            className={cn(
              'flex items-center gap-1 px-2 py-1 rounded-full text-sm',
              player.hasBingo
                ? 'bg-yellow-400 text-yellow-900'
                : player.isConnected
                ? 'bg-white/20 text-white'
                : 'bg-white/10 text-white/50'
            )}
          >
            {player.hasBingo ? (
              <Trophy className="w-3 h-3" />
            ) : (
              <User className="w-3 h-3" />
            )}
            <span>{player.nickname}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <User className="w-5 h-5" />
          参加者
        </h3>
        <span className="text-sm text-white/80">{players.length}人</span>
      </div>
      
      <div className="space-y-1 max-h-60 overflow-y-auto">
        {players.length === 0 ? (
          <p className="text-white/50 text-sm py-2">まだ参加者がいません</p>
        ) : (
          players.map((player, index) => (
            <div
              key={index}
              className={cn(
                'flex items-center justify-between px-3 py-2 rounded-lg',
                'transition-all duration-300',
                player.hasBingo
                  ? 'bg-gradient-to-r from-yellow-400 to-orange-400 text-yellow-900 animate-winner-slide-in'
                  : 'bg-white/10 text-white'
              )}
            >
              <div className="flex items-center gap-2">
                {player.hasBingo ? (
                  <Trophy className="w-4 h-4" />
                ) : (
                  <User className="w-4 h-4 opacity-70" />
                )}
                <span className={cn(
                  'font-medium',
                  !player.isConnected && 'opacity-50'
                )}>
                  {player.nickname}
                </span>
                {player.hasBingo && (
                  <span className="text-xs font-bold bg-yellow-900/20 px-1.5 py-0.5 rounded">
                    BINGO!
                  </span>
                )}
              </div>
              
              {showConnectionStatus && (
                <div className={cn(
                  'flex items-center gap-1 text-xs',
                  player.isConnected ? 'text-green-300' : 'text-red-300'
                )}>
                  {player.isConnected ? (
                    <Wifi className="w-3 h-3" />
                  ) : (
                    <WifiOff className="w-3 h-3" />
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
