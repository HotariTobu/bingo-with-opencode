/**
 * パーティ向け派手な背景
 */

import { cn } from '@/lib/utils';

interface PartyBackgroundProps {
  children: React.ReactNode;
  className?: string;
}

export function PartyBackground({ children, className }: PartyBackgroundProps) {
  return (
    <div
      className={cn(
        'min-h-screen w-full',
        'bg-gradient-to-br from-purple-900 via-pink-800 to-orange-700',
        'relative overflow-hidden',
        className
      )}
    >
      {/* 装飾的な円 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-purple-500/30 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/4 -right-20 w-60 h-60 bg-pink-500/30 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute -bottom-20 left-1/3 w-72 h-72 bg-orange-500/30 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/4 w-40 h-40 bg-yellow-500/20 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1.5s' }} />
      </div>
      
      {/* キラキラエフェクト */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full animate-twinkle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>
      
      {/* コンテンツ */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}

/**
 * ヘッダーコンポーネント
 */
interface PartyHeaderProps {
  title?: string;
  roomId?: string;
  currentNumber?: number | null;
  className?: string;
}

export function PartyHeader({
  title = 'BINGO PARTY!',
  roomId,
  currentNumber,
  className,
}: PartyHeaderProps) {
  return (
    <header className={cn(
      'flex items-center justify-between px-4 py-3',
      'bg-black/20 backdrop-blur-sm',
      className
    )}>
      <h1 className="text-xl font-bold text-white drop-shadow-lg">
        {title}
      </h1>
      
      <div className="flex items-center gap-4">
        {currentNumber !== undefined && currentNumber !== null && (
          <div className="flex items-center gap-2">
            <span className="text-white/70 text-sm">現在:</span>
            <span className="text-2xl font-bold text-yellow-400 drop-shadow-lg">
              {currentNumber}
            </span>
          </div>
        )}
        
        {roomId && (
          <div className="px-3 py-1 bg-white/20 rounded-full">
            <span className="text-white text-sm">
              Room: <span className="font-mono font-bold">{roomId}</span>
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
