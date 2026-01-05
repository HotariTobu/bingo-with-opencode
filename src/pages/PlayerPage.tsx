/**
 * 参加者ページ - ビンゴカード表示
 */

import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PartyBackground, PartyHeader } from '@/components/PartyBackground';
import { BingoCard } from '@/components/BingoCard';
import { DrawnNumbers } from '@/components/DrawnNumbers';
import { PlayerList } from '@/components/PlayerList';
import { WinnerBanner } from '@/components/WinnerBanner';
import { fireBingoConfetti, fireGameFinishedConfetti } from '@/components/Confetti';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useGameState } from '@/hooks/useGameState';
import { useSession } from '@/hooks/useSession';
import { nicknameSchema, type NicknameInput } from '@/lib/schemas';
import { Loader2, WifiOff, User } from 'lucide-react';

export function PlayerPage() {
  const { roomId } = useParams({ from: '/room/$roomId' });
  const navigate = useNavigate();
  const { getSession } = useSession(roomId);
  
  const [myNickname, setMyNickname] = useState<string | null>(null);
  
  // ニックネーム入力フォーム
  const nicknameForm = useForm<NicknameInput>({
    resolver: zodResolver(nicknameSchema),
    defaultValues: {
      nickname: '',
    },
  });
  
  const handleBingo = useCallback((nickname: string, rank: number) => {
    // 自分がビンゴした場合は派手なエフェクト
    if (nickname === myNickname) {
      fireBingoConfetti();
    }
  }, [myNickname]);
  
  const handleGameFinished = useCallback(() => {
    fireGameFinishedConfetti();
  }, []);
  
  const handleRoomClosed = useCallback(() => {
    navigate({ to: '/' });
  }, [navigate]);
  
  const {
    roomState,
    myCard,
    isConnected,
    isLoading,
    error,
    needsNickname,
    connect,
    joinRoom,
  } = useGameState({
    roomId,
    role: 'player',
    onBingo: handleBingo,
    onGameFinished: handleGameFinished,
    onRoomClosed: handleRoomClosed,
  });
  
  // 接続
  useEffect(() => {
    connect();
  }, [connect]);
  
  // セッションからニックネームを取得
  useEffect(() => {
    const session = getSession();
    if (session?.nickname) {
      setMyNickname(session.nickname);
    }
  }, [getSession]);
  
  // ニックネーム送信
  const handleSubmitNickname = nicknameForm.handleSubmit((data) => {
    setMyNickname(data.nickname);
    joinRoom(data.nickname);
  });
  
  // 現在の番号
  const currentNumber = roomState?.drawnNumbers.length 
    ? roomState.drawnNumbers[roomState.drawnNumbers.length - 1]
    : null;
  
  // 自分がビンゴしたか
  const myBingo = roomState?.players.find(
    p => p.nickname === myNickname && p.hasBingo
  );
  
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
  
  // ニックネーム入力が必要
  if (needsNickname) {
    return (
      <PartyBackground>
        <div className="min-h-screen flex flex-col items-center justify-center p-4">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white drop-shadow-lg mb-2">
              BINGO PARTY!
            </h1>
            <div className="px-4 py-2 bg-white/20 rounded-full inline-block">
              <span className="text-white">Room: <span className="font-mono font-bold">{roomId}</span></span>
            </div>
          </div>
          
          <Card className="w-full max-w-md bg-white/10 backdrop-blur-md border-white/20">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <User className="w-5 h-5" />
                ニックネームを入力
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitNickname} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nickname" className="text-white">
                    ニックネーム
                  </Label>
                  <Input
                    id="nickname"
                    type="text"
                    maxLength={20}
                    placeholder="あなたの名前"
                    {...nicknameForm.register('nickname')}
                    className="bg-white/20 border-white/30 text-white placeholder:text-white/50"
                  />
                  {nicknameForm.formState.errors.nickname && (
                    <p className="text-red-300 text-sm">
                      {nicknameForm.formState.errors.nickname.message}
                    </p>
                  )}
                </div>
                
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3"
                >
                  参加する
                </Button>
              </form>
            </CardContent>
          </Card>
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
          {/* ホスト不在警告 */}
          {roomState && !roomState.hostConnected && (
            <div className="bg-yellow-500/20 border border-yellow-500/50 text-yellow-200 px-4 py-3 rounded-lg flex items-center gap-2">
              <WifiOff className="w-5 h-5" />
              <div>
                <p className="font-bold">ホストが不在です</p>
                <p className="text-sm">ホストの接続を待っています...</p>
              </div>
            </div>
          )}
          
          {/* ウェルカムメッセージ */}
          {myNickname && (
            <div className="text-center">
              <p className="text-white text-lg">
                ようこそ <span className="font-bold text-yellow-400">{myNickname}</span> さん！
              </p>
            </div>
          )}
          
          {/* 自分がビンゴした場合 */}
          {myBingo && (
            <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-yellow-900 px-6 py-4 rounded-xl text-center animate-pulse">
              <p className="text-2xl font-bold">BINGO!</p>
              <p className="text-sm">おめでとうございます！</p>
            </div>
          )}
          
          {/* ビンゴカード */}
          {myCard && (
            <div className="flex justify-center">
              <BingoCard
                card={myCard}
                drawnNumbers={roomState?.drawnNumbers || []}
                size="md"
              />
            </div>
          )}
          
          {/* 待機中メッセージ */}
          {roomState?.status === 'waiting' && (
            <p className="text-white/70 text-center">
              ホストがゲームを開始するのを待っています...
            </p>
          )}
          
          {/* ゲーム終了メッセージ */}
          {roomState?.status === 'finished' && (
            <div className="text-center text-white">
              <p className="text-xl font-bold mb-2">ゲーム終了！</p>
              <p className="text-white/70">ホストが次のアクションを選択中...</p>
            </div>
          )}
          
          {/* 抽選済み番号（コンパクト） */}
          {roomState?.status === 'playing' && (
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <DrawnNumbers 
                drawnNumbers={roomState?.drawnNumbers || []} 
                compact 
              />
            </div>
          )}
          
          {/* 勝者 */}
          {roomState?.winners && roomState.winners.length > 0 && (
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <WinnerBanner
                winners={roomState.winners}
                targetCount={roomState.settings.winnerCount}
                compact
              />
            </div>
          )}
          
          {/* 参加者一覧（コンパクト） */}
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
            <h3 className="text-white font-bold mb-2">
              参加者 ({roomState?.players.length || 0}人)
            </h3>
            <PlayerList 
              players={roomState?.players || []} 
              compact 
              showConnectionStatus={false}
            />
          </div>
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
