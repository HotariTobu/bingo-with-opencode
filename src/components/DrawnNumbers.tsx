/**
 * 抽選済み番号一覧（B/I/N/G/O列ごとに分類）
 */

import { useMemo } from 'react';
import { groupNumbersByColumn, COLUMN_LABELS, TOTAL_NUMBERS } from '@/lib/bingo';
import { cn } from '@/lib/utils';

interface DrawnNumbersProps {
  drawnNumbers: number[];
  compact?: boolean;
  className?: string;
}

export function DrawnNumbers({
  drawnNumbers,
  compact = false,
  className,
}: DrawnNumbersProps) {
  const grouped = useMemo(
    () => groupNumbersByColumn(drawnNumbers),
    [drawnNumbers]
  );
  
  const columnColors: Record<typeof COLUMN_LABELS[number], { bg: string; text: string; badge: string }> = {
    B: { bg: 'bg-blue-100', text: 'text-blue-700', badge: 'bg-blue-500' },
    I: { bg: 'bg-green-100', text: 'text-green-700', badge: 'bg-green-500' },
    N: { bg: 'bg-yellow-100', text: 'text-yellow-700', badge: 'bg-yellow-500' },
    G: { bg: 'bg-orange-100', text: 'text-orange-700', badge: 'bg-orange-500' },
    O: { bg: 'bg-red-100', text: 'text-red-700', badge: 'bg-red-500' },
  };

  if (compact) {
    return (
      <div className={cn('space-y-1', className)}>
        <div className="text-sm text-white/80 font-medium">
          抽選済み ({drawnNumbers.length}/{TOTAL_NUMBERS})
        </div>
        <div className="flex flex-wrap gap-1">
          {COLUMN_LABELS.map((label) => (
            <div key={label} className="flex items-center gap-1">
              <span className={cn(
                'px-1.5 py-0.5 rounded text-xs font-bold text-white',
                columnColors[label].badge
              )}>
                {label}
              </span>
              <span className="text-xs text-white/90">
                {grouped[label].join(', ') || '-'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white">抽選済み番号</h3>
        <span className="text-sm text-white/80">
          {drawnNumbers.length} / {TOTAL_NUMBERS}
        </span>
      </div>
      
      <div className="grid grid-cols-1 gap-2">
        {COLUMN_LABELS.map((label) => (
          <div
            key={label}
            className={cn(
              'flex items-start gap-2 p-2 rounded-lg',
              columnColors[label].bg
            )}
          >
            <span className={cn(
              'px-2 py-1 rounded font-bold text-white min-w-[2rem] text-center',
              columnColors[label].badge
            )}>
              {label}
            </span>
            <div className="flex flex-wrap gap-1 flex-1">
              {grouped[label].length > 0 ? (
                grouped[label].map((num) => (
                  <span
                    key={num}
                    className={cn(
                      'px-2 py-0.5 rounded text-sm font-medium',
                      columnColors[label].text,
                      'bg-white/50'
                    )}
                  >
                    {num}
                  </span>
                ))
              ) : (
                <span className="text-sm text-gray-400">-</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
