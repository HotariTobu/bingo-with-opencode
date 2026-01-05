/**
 * ホストページ - ゲーム進行
 */

import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from '@tanstack/react-router';
import { PartyBackground, PartyHeader } from '@/components/PartyBackground';
import { NumberSlot } from '@/components/NumberSlot';
import { DrawnNumbers } from '@/components/DrawnNumbers';
import { PlayerList } from '@/components/PlayerList';
import { WinnerBanner } from '@/components/WinnerBanner';
import { GameEndDialog } from '@/components/GameEndDialog';
import { fireBingoConfetti, fireGameFinishedConfetti } from '@/components/Confetti';
import { Button } from '@/components/ui/button';
import { useGameState } from '@/hooks/useGameState';
import { Play, Dices, Copy, Check, Loader2, ExternalLink } from 'lucide-react';

export function HostPage() {
  const { roomId } = useParams({ from: '/room/$roomId/host' });
  const navigate = useNavigate();
  
  const [copied, setCopied] = useState(false);
  const [showGameEnd, setShowGameEnd] = useState(false);
  
  const handleBingo = useCallback((nickname: string, rank: number) => {
    fireBingoConfetti();
  }, []);
  
  const handleGameFinished = useCallback(() => {
    fireGameFinishedConfetti();
    setShowGameEnd(true);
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
    createRoom,
    startGame,
    drawNumber,
    resetGame,
    endRoom,
  } = useGameState({
    roomId,
    role: 'host',
    onBingo: handleBingo,
    onGameFinished: handleGameFinished,
    onRoomClosed: handleRoomClosed,
  });
  
  // ホストセッションの存在確認フラグ
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  
  // セッション確認
  useEffect(() => {
    if (roomId && !hasCheckedSession) {
      const sessionKey = `bingo_session_${roomId}`;
      const sessionData = localStorage.getItem(sessionKey);
      if (sessionData) {
        try {
          const parsed = JSON.parse(sessionData);
          if (parsed.role === 'host' && parsed.sessionId) {
            setHasSession(true);
          }
        } catch {}
      }
      setHasCheckedSession(true);
    }
  }, [roomId, hasCheckedSession]);
  
  // 接続
  useEffect(() => {
    if (hasCheckedSession) {
      connect();
    }
  }, [hasCheckedSession, connect]);
  
  // ルームがない場合は作成（初回アクセス時、セッションがない場合のみ）
  useEffect(() => {
    if (isConnected && !roomState && !isLoading && hasCheckedSession && !hasSession) {
      // セッションがない場合は新規作成（勝者数はデフォルト3）
      createRoom(3);
    }
  }, [isConnected, roomState, isLoading, hasCheckedSession, hasSession, createRoom]);
  
  // 共有リンクをコピー
  const copyShareLink = () => {
    const url = `${window.location.origin}/room/${roomId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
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
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
            <p>接続中...</p>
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
            <p className="text-red-300 mb-4">{error}</p>
            <Button onClick={() => navigate({ to: '/' })}>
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
        <PartyHeader 
          roomId={roomId} 
          currentNumber={roomState?.status === 'playing' ? currentNumber : undefined}
        />
        
        <main className="flex-1 p-4 space-y-4 overflow-y-auto">
          {/* 待機中 */}
          {roomState?.status === 'waiting' && (
            <>
              {/* 共有リンク */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <h3 className="text-white font-bold mb-2">共有リンク</h3>
                <div className="flex gap-2">
                  <div className="flex-1 bg-white/20 rounded-lg px-3 py-2 text-white text-sm truncate">
                    {window.location.origin}/room/{roomId}
                  </div>
                  <Button
                    onClick={copyShareLink}
                    size="icon"
                    className="bg-white/20 border-white/30 text-white hover:bg-white/30"
                  >
                    {copied ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                
                {/* ディスプレイ用リンク */}
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-white/70 text-sm">大画面表示:</span>
                  <a
                    href={`/room/${roomId}/display`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-yellow-400 text-sm flex items-center gap-1 hover:underline"
                  >
                    /room/{roomId}/display
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              
              {/* 参加者一覧 */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <PlayerList 
                  players={roomState?.players || []} 
                  showConnectionStatus={true}
                />
              </div>
              
              {/* 設定 */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <p className="text-white/80">
                  勝者 <span className="font-bold text-yellow-400">{roomState?.settings.winnerCount}人</span> でゲーム終了
                </p>
              </div>
              
              {/* ゲーム開始ボタン */}
              <Button
                onClick={startGame}
                disabled={!roomState || roomState.players.length === 0}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-4 text-lg"
              >
                <Play className="w-6 h-6 mr-2" />
                ゲーム開始
              </Button>
              
              {roomState?.players.length === 0 && (
                <p className="text-white/50 text-center text-sm">
                  参加者がいません。共有リンクを送って参加者を待ちましょう。
                </p>
              )}
            </>
          )}
          
          {/* プレイ中 */}
          {roomState?.status === 'playing' && (
            <>
              {/* 現在の番号 */}
              <div className="flex justify-center py-4">
                <NumberSlot number={currentNumber ?? null} size="xl" />
              </div>
              
              {/* 抽選ボタン */}
              <Button
                onClick={drawNumber}
                className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold py-4 text-lg"
              >
                <Dices className="w-6 h-6 mr-2" />
                次の番号を抽選
              </Button>
              
              {/* 抽選済み番号 */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <DrawnNumbers drawnNumbers={roomState?.drawnNumbers || []} />
              </div>
              
              {/* 勝者 */}
              {roomState?.winners.length > 0 && (
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                  <WinnerBanner
                    winners={roomState.winners}
                    targetCount={roomState.settings.winnerCount}
                  />
                </div>
              )}
              
              {/* 参加者一覧（コンパクト） */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <h3 className="text-white font-bold mb-2">参加者 ({roomState?.players.length}人)</h3>
                <PlayerList players={roomState?.players || []} compact />
              </div>
            </>
          )}
          
          {/* ゲーム終了 */}
          {roomState?.status === 'finished' && showGameEnd && (
            <GameEndDialog
              winners={roomState.winners}
              onReplaySameCards={() => {
                resetGame(false);
                setShowGameEnd(false);
              }}
              onReplayNewCards={() => {
                resetGame(true);
                setShowGameEnd(false);
              }}
              onEndRoom={() => {
                endRoom();
              }}
            />
          )}
        </main>
        
        {/* 接続状態 */}
        <footer className="px-4 py-2 bg-black/20">
          <div className="flex items-center justify-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className="text-white/70">
              {isConnected ? '接続中' : '切断'}
            </span>
          </div>
        </footer>
      </div>
    </PartyBackground>
  );
}
