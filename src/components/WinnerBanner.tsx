/**
 * 勝者表示バナー
 */

import { cn } from '@/lib/utils';
import type { WinnerInfo } from '@/server/types';
import { Trophy, Medal } from 'lucide-react';

interface WinnerBannerProps {
  winners: WinnerInfo[];
  targetCount: number;
  compact?: boolean;
  className?: string;
}

export function WinnerBanner({
  winners,
  targetCount,
  compact = false,
  className,
}: WinnerBannerProps) {
  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="w-5 h-5 flex items-center justify-center text-xs font-bold">{rank}</span>;
  };
  
  const getRankStyle = (rank: number) => {
    if (rank === 1) return 'from-yellow-400 to-amber-500 text-yellow-900';
    if (rank === 2) return 'from-gray-300 to-gray-400 text-gray-800';
    if (rank === 3) return 'from-amber-500 to-amber-600 text-amber-900';
    return 'from-purple-400 to-purple-500 text-white';
  };

  if (winners.length === 0) {
    return (
      <div className={cn('text-white/60 text-sm', className)}>
        勝者 (0/{targetCount})
      </div>
    );
  }

  if (compact) {
    return (
      <div className={cn('space-y-1', className)}>
        <div className="text-sm text-white/80 font-medium flex items-center gap-2">
          <Trophy className="w-4 h-4 text-yellow-400" />
          勝者 ({winners.length}/{targetCount})
        </div>
        <div className="flex flex-wrap gap-1">
          {winners.map((winner) => (
            <div
              key={winner.sessionId}
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                'bg-gradient-to-r',
                getRankStyle(winner.rank)
              )}
            >
              {getRankIcon(winner.rank)}
              <span>{winner.nickname}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          勝者
        </h3>
        <span className="text-sm text-white/80">
          {winners.length} / {targetCount}
        </span>
      </div>
      
      <div className="space-y-2">
        {winners.map((winner) => (
          <div
            key={winner.sessionId}
            className={cn(
              'flex items-center gap-3 px-4 py-3 rounded-xl',
              'bg-gradient-to-r shadow-lg',
              'animate-winner-slide-in',
              getRankStyle(winner.rank)
            )}
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white/30">
              {getRankIcon(winner.rank)}
            </div>
            <div>
              <div className="font-bold">{winner.nickname}</div>
              <div className="text-xs opacity-75">
                {winner.rank === 1 && '1st Place!'}
                {winner.rank === 2 && '2nd Place!'}
                {winner.rank === 3 && '3rd Place!'}
                {winner.rank > 3 && `${winner.rank}th Place`}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
