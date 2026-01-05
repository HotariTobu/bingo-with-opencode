/**
 * 現在の番号表示（スロット風アニメーション）
 */

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { getColumnLabel, MIN_NUMBER, MAX_NUMBER } from '@/lib/bingo';

interface NumberSlotProps {
  number: number | null;
  isSpinning?: boolean;
  size?: 'md' | 'lg' | 'xl';
  className?: string;
}

export function NumberSlot({
  number,
  isSpinning = false,
  size = 'lg',
  className,
}: NumberSlotProps) {
  const [displayNumber, setDisplayNumber] = useState<number | null>(null);
  const [animating, setAnimating] = useState(false);
  
  useEffect(() => {
    if (number === null) {
      setDisplayNumber(null);
      return;
    }
    
    if (number !== displayNumber) {
      setAnimating(true);
      
      // スロット風のアニメーション
      let count = 0;
      const maxCount = 15;
      const interval = setInterval(() => {
        setDisplayNumber(Math.floor(Math.random() * MAX_NUMBER) + MIN_NUMBER);
        count++;
        
        if (count >= maxCount) {
          clearInterval(interval);
          setDisplayNumber(number);
          setAnimating(false);
        }
      }, 50);
      
      return () => clearInterval(interval);
    }
  }, [number, displayNumber]);
  
  const sizeClasses = {
    md: 'w-20 h-20 text-3xl',
    lg: 'w-28 h-28 text-5xl',
    xl: 'w-36 h-36 text-6xl',
  };
  
  const columnLabel = displayNumber ? getColumnLabel(displayNumber) : null;
  
  const columnColors: Record<string, string> = {
    B: 'from-blue-500 to-blue-700',
    I: 'from-green-500 to-green-700',
    N: 'from-yellow-500 to-yellow-700',
    G: 'from-orange-500 to-orange-700',
    O: 'from-red-500 to-red-700',
  };

  if (displayNumber === null) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl',
          'bg-gradient-to-br from-gray-300 to-gray-500',
          'border-4 border-gray-200 shadow-xl',
          sizeClasses[size],
          className
        )}
      >
        <span className="text-white/50">?</span>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      {/* 列ラベル */}
      {columnLabel && (
        <div className={cn(
          'px-4 py-1 rounded-full text-white font-bold text-lg',
          'bg-gradient-to-r',
          columnColors[columnLabel]
        )}>
          {columnLabel}
        </div>
      )}
      
      {/* 番号 */}
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl font-bold text-white',
          'border-4 shadow-xl',
          'bg-gradient-to-br',
          columnLabel ? columnColors[columnLabel] : 'from-purple-500 to-purple-700',
          columnLabel ? 'border-white/30' : 'border-purple-300',
          sizeClasses[size],
          animating && 'animate-slot-spin',
          !animating && 'animate-pulse-glow'
        )}
      >
        {displayNumber}
      </div>
    </div>
  );
}
