/**
 * ビンゴカードの個別セル
 */

import { cn } from '@/lib/utils';

interface BingoCellProps {
  number: number;
  isMarked: boolean;
  isFree: boolean;
  isNewlyMarked?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BingoCell({
  number,
  isMarked,
  isFree,
  isNewlyMarked = false,
  size = 'md',
}: BingoCellProps) {
  const sizeClasses = {
    sm: 'w-10 h-10 text-sm',
    md: 'w-12 h-12 text-base',
    lg: 'w-16 h-16 text-xl',
  };

  return (
    <div
      className={cn(
        'relative flex items-center justify-center font-bold rounded-lg border-2 transition-all duration-300',
        sizeClasses[size],
        isFree && 'bg-gradient-to-br from-yellow-400 to-orange-500 border-yellow-300 text-white',
        !isFree && !isMarked && 'bg-white/90 border-purple-300 text-purple-900',
        !isFree && isMarked && 'bg-gradient-to-br from-pink-500 to-purple-600 border-pink-300 text-white',
        isNewlyMarked && 'animate-cell-mark',
        'shadow-md hover:shadow-lg'
      )}
    >
      {isFree ? (
        <span className="text-xs font-bold">FREE</span>
      ) : (
        <span>{number}</span>
      )}
      
      {/* マーク済みエフェクト */}
      {isMarked && !isFree && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="absolute inset-1 rounded-md bg-white/20 animate-pulse-glow" />
        </div>
      )}
    </div>
  );
}
