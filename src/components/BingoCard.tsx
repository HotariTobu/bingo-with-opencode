/**
 * 5x5 ビンゴカード
 */

import { useMemo, useRef, useEffect } from 'react';
import { BingoCell } from './BingoCell';
import { COLUMN_LABELS, FREE_CELL } from '@/lib/bingo';
import { cn } from '@/lib/utils';

interface BingoCardProps {
  card: number[][];
  drawnNumbers: number[];
  size?: 'sm' | 'md' | 'lg';
  showHeader?: boolean;
  className?: string;
}

export function BingoCard({
  card,
  drawnNumbers,
  size = 'md',
  showHeader = true,
  className,
}: BingoCardProps) {
  const drawnSet = useMemo(() => new Set(drawnNumbers), [drawnNumbers]);
  const prevDrawnRef = useRef<Set<number>>(new Set());
  
  // 新しくマークされた番号を追跡
  const newlyMarked = useMemo(() => {
    const newMarks = new Set<number>();
    for (const num of drawnNumbers) {
      if (!prevDrawnRef.current.has(num)) {
        newMarks.add(num);
      }
    }
    return newMarks;
  }, [drawnNumbers]);
  
  // 前回の抽選済み番号を更新
  useEffect(() => {
    prevDrawnRef.current = new Set(drawnNumbers);
  }, [drawnNumbers]);

  const headerSizeClasses = {
    sm: 'w-10 text-xs',
    md: 'w-12 text-sm',
    lg: 'w-16 text-base',
  };

  return (
    <div className={cn('inline-block', className)}>
      {/* ヘッダー (B I N G O) */}
      {showHeader && (
        <div className="flex justify-center gap-1 mb-1">
          {COLUMN_LABELS.map((label) => (
            <div
              key={label}
              className={cn(
                'flex items-center justify-center font-bold text-white',
                'bg-gradient-to-b from-purple-600 to-purple-800 rounded-t-lg py-1',
                headerSizeClasses[size]
              )}
            >
              {label}
            </div>
          ))}
        </div>
      )}
      
      {/* カード本体 */}
      <div className="flex flex-col gap-1 p-2 bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl shadow-xl">
        {card.map((row, rowIndex) => (
          <div key={rowIndex} className="flex gap-1">
            {row.map((number, colIndex) => {
              const isFree = rowIndex === FREE_CELL.row && colIndex === FREE_CELL.col;
              const isMarked = isFree || drawnSet.has(number);
              const isNewlyMarked = newlyMarked.has(number);
              
              return (
                <BingoCell
                  key={`${rowIndex}-${colIndex}`}
                  number={number}
                  isMarked={isMarked}
                  isFree={isFree}
                  isNewlyMarked={isNewlyMarked}
                  size={size}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
