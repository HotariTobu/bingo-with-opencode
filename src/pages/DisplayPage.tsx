/**
 * 観戦ページ - 大画面表示用（読み取り専用）
 */

import { useEffect, useCallback } from 'react';
import { useParams, useNavigate } from '@tanstack/react-router';
import { QRCodeSVG } from 'qrcode.react';
import { PartyBackground } from '@/components/PartyBackground';
import { NumberSlot } from '@/components/NumberSlot';
import { DrawnNumbers } from '@/components/DrawnNumbers';
import { PlayerList } from '@/components/PlayerList';
import { WinnerBanner } from '@/components/WinnerBanner';
import { fireBingoConfetti, fireGameFinishedConfetti } from '@/components/Confetti';
import { useGameState } from '@/hooks/useGameState';
import { TOTAL_NUMBERS } from '@/lib/bingo';
import { Loader2, Monitor, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function DisplayPage() {
  const { roomId } = useParams({ from: '/room/$roomId/display' });
  const navigate = useNavigate();
  
  const handleBingo = useCallback(() => {
    fireBingoConfetti();
  }, []);
  
  const handleGameFinished = useCallback(() => {
    fireGameFinishedConfetti();
  }, []);
  
  const handleRoomClosed = useCallback(() => {
    navigate({ to: '/' });
  }, [navigate]);
  
  const {
    roomState,
    isConnected,
    isLoading,
    error,
    connect,
  } = useGameState({
    roomId,
    role: 'display',
    onBingo: handleBingo,
    onGameFinished: handleGameFinished,
    onRoomClosed: handleRoomClosed,
  });
  
  // 接続
  useEffect(() => {
    connect();
  }, [connect]);
  
  // 現在の番号
  const currentNumber = roomState?.drawnNumbers.length 
    ? roomState.drawnNumbers[roomState.drawnNumbers.length - 1]
    : null;
  
  // ローディング中
  if (isLoading) {
    return (
      <PartyBackground>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center text-white">
            <Loader2 className="w-16 h-16 animate-spin mx-auto mb-4" />
            <p className="text-xl">接続中...</p>
          </div>
        </div>
      </PartyBackground>
    );
  }
  
  // エラー
  if (error && !roomState) {
    return (
      <PartyBackground>
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="text-center text-white">
            <p className="text-red-300 text-xl mb-4">{error}</p>
            <Button onClick={() => navigate({ to: '/' })} size="lg">
              ホームに戻る
            </Button>
          </div>
        </div>
      </PartyBackground>
    );
  }

  return (
    <PartyBackground>
      <div className="min-h-screen flex flex-col">
        {/* ヘッダー */}
        <header className="flex items-center justify-between px-8 py-6 bg-black/30">
          <h1 className="text-4xl font-bold text-white drop-shadow-lg flex items-center gap-3">
            <Monitor className="w-10 h-10" />
            BINGO PARTY!
          </h1>
          
          <div className="flex items-center gap-6">
            <div className="px-6 py-2 bg-white/20 rounded-full">
              <span className="text-white text-xl">
                Room: <span className="font-mono font-bold text-2xl">{roomId}</span>
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
              <span className="text-white/70">
                {isConnected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
          </div>
        </header>
        
        <main className="flex-1 p-8">
          {/* 待機中 */}
          {roomState?.status === 'waiting' && (
            <div className="h-full flex items-center justify-center gap-16">
              {/* QRコード */}
              <div className="flex flex-col items-center">
                <div className="bg-white p-6 rounded-2xl shadow-2xl">
                  <QRCodeSVG 
                    value={`${window.location.origin}/room/${roomId}`}
                    size={280}
                    level="H"
                  />
                </div>
                <div className="mt-6 text-center">
                  <div className="flex items-center justify-center gap-2 text-white text-xl mb-2">
                    <Smartphone className="w-6 h-6" />
                    <span>スマホで参加</span>
                  </div>
                  <p className="text-white/70 text-lg">
                    QRコードをスキャンするか
                  </p>
                  <p className="text-yellow-400 font-mono text-2xl font-bold mt-2">
                    {window.location.origin}/room/{roomId}
                  </p>
                </div>
              </div>
              
              {/* 参加者リスト */}
              <div className="flex flex-col items-center">
                <div className="text-center text-white mb-8">
                  <p className="text-3xl font-bold mb-2">ゲーム開始を待っています...</p>
                  <p className="text-xl text-white/70">
                    参加者: <span className="text-yellow-400 font-bold text-2xl">{roomState.players.length}</span>人
                  </p>
                </div>
                
                <div className="w-full max-w-md bg-white/10 backdrop-blur-sm rounded-2xl p-6">
                  <PlayerList 
                    players={roomState.players} 
                    showConnectionStatus={true}
                  />
                </div>
              </div>
            </div>
          )}
          
          {/* プレイ中 */}
          {(roomState?.status === 'playing' || roomState?.status === 'finished') && (
            <div className="grid grid-cols-3 gap-8 h-full">
              {/* 左列: 現在の番号 */}
              <div className="flex flex-col items-center justify-start pt-8">
                <h2 className="text-2xl font-bold text-white mb-6">現在の番号</h2>
                <NumberSlot number={currentNumber ?? null} size="xl" />
                
                {roomState?.status === 'finished' && (
                  <div className="mt-8 text-center">
                    <p className="text-3xl font-bold text-yellow-400 animate-pulse">
                      ゲーム終了！
                    </p>
                  </div>
                )}
              </div>
              
              {/* 中央: 抽選済み番号 */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 overflow-y-auto">
                <DrawnNumbers drawnNumbers={roomState?.drawnNumbers || []} />
              </div>
              
              {/* 右列: 参加者・勝者 */}
              <div className="flex flex-col gap-6">
                {/* 勝者 */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
                  <WinnerBanner
                    winners={roomState?.winners || []}
                    targetCount={roomState?.settings.winnerCount || 3}
                  />
                </div>
                
                {/* 参加者 */}
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 flex-1 overflow-y-auto">
                  <PlayerList 
                    players={roomState?.players || []} 
                    showConnectionStatus={true}
                  />
                </div>
              </div>
            </div>
          )}
        </main>
        
        {/* フッター */}
        <footer className="px-8 py-4 bg-black/30">
          <div className="flex items-center justify-between text-white/50 text-sm">
            <span>Display Mode - Read Only</span>
            <span>
              {roomState?.status === 'waiting' && '待機中'}
              {roomState?.status === 'playing' && `プレイ中 - 抽選済み: ${roomState.drawnNumbers.length}/${TOTAL_NUMBERS}`}
              {roomState?.status === 'finished' && 'ゲーム終了'}
            </span>
          </div>
        </footer>
      </div>
    </PartyBackground>
  );
}
