/**
 * ゲーム終了ダイアログ
 */

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { WinnerInfo } from '@/server/types';
import { Trophy, RefreshCw, Shuffle, LogOut } from 'lucide-react';

interface GameEndDialogProps {
  winners: WinnerInfo[];
  onReplaySameCards: () => void;
  onReplayNewCards: () => void;
  onEndRoom: () => void;
  className?: string;
}

export function GameEndDialog({
  winners,
  onReplaySameCards,
  onReplayNewCards,
  onEndRoom,
  className,
}: GameEndDialogProps) {
  const getRankEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `${rank}位`;
  };

  return (
    <div className={cn(
      'fixed inset-0 z-50 flex items-center justify-center p-4',
      'bg-black/60 backdrop-blur-sm',
      className
    )}>
      <div className="w-full max-w-md bg-gradient-to-br from-purple-900 to-pink-900 rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
        {/* ヘッダー */}
        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 px-6 py-4 text-center">
          <h2 className="text-2xl font-bold text-yellow-900 flex items-center justify-center gap-2">
            <Trophy className="w-8 h-8" />
            ゲーム終了！
          </h2>
        </div>
        
        {/* 勝者リスト */}
        <div className="px-6 py-4">
          <h3 className="text-lg font-bold text-white mb-3">勝者</h3>
          <div className="space-y-2">
            {winners.map((winner) => (
              <div
                key={winner.sessionId}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl',
                  winner.rank === 1 && 'bg-gradient-to-r from-yellow-400 to-amber-500 text-yellow-900',
                  winner.rank === 2 && 'bg-gradient-to-r from-gray-300 to-gray-400 text-gray-800',
                  winner.rank === 3 && 'bg-gradient-to-r from-amber-500 to-amber-600 text-amber-900',
                  winner.rank > 3 && 'bg-white/20 text-white'
                )}
              >
                <span className="text-2xl">{getRankEmoji(winner.rank)}</span>
                <span className="font-bold text-lg">{winner.nickname}</span>
              </div>
            ))}
          </div>
        </div>
        
        {/* アクションボタン */}
        <div className="px-6 py-4 space-y-3 border-t border-white/10">
          <p className="text-white/80 text-center text-sm mb-2">
            次のゲームを開始しますか？
          </p>
          
          <Button
            onClick={onReplaySameCards}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3"
          >
            <RefreshCw className="w-5 h-5 mr-2" />
            同じカードで再プレイ
          </Button>
          
          <Button
            onClick={onReplayNewCards}
            className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white font-bold py-3"
          >
            <Shuffle className="w-5 h-5 mr-2" />
            新しいカードで再プレイ
          </Button>
          
          <Button
            onClick={onEndRoom}
            variant="outline"
            className="w-full border-white/30 text-white hover:bg-white/10 font-bold py-3"
          >
            <LogOut className="w-5 h-5 mr-2" />
            ルームを終了
          </Button>
        </div>
      </div>
    </div>
  );
}
