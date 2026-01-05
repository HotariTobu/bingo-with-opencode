/**
 * ホームページ - ルーム作成/参加
 */

import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PartyBackground } from '@/components/PartyBackground';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createRoomSchema, joinRoomSchema, type CreateRoomInput, type JoinRoomInput } from '@/lib/schemas';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useCallback, useEffect, useState } from 'react';
import type { ServerMessage } from '@/server/types';
import { Sparkles, Users, Loader2 } from 'lucide-react';

export function HomePage() {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ルーム作成フォーム
  const createForm = useForm<CreateRoomInput>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: {
      winnerCount: 3,
    },
  });

  // ルーム参加フォーム
  const joinForm = useForm<JoinRoomInput>({
    resolver: zodResolver(joinRoomSchema),
    defaultValues: {
      roomId: '',
    },
  });

  // WebSocket接続
  const handleMessage = useCallback((message: ServerMessage) => {
    if (message.type === 'host_created') {
      // ルーム作成成功 - ホストページへ遷移
      navigate({ to: '/room/$roomId/host', params: { roomId: message.roomId } });
    } else if (message.type === 'error') {
      setError(message.message);
      setIsCreating(false);
      setIsJoining(false);
    }
  }, [navigate]);

  const { isConnected, connect, sendMessage } = useWebSocket({
    onMessage: handleMessage,
    autoConnect: false,
  });

  // ルーム作成
  const handleCreateRoom = createForm.handleSubmit((data) => {
    setError(null);
    setIsCreating(true);
    
    if (!isConnected) {
      connect();
    }
    
    // 接続後にメッセージ送信
    const checkAndSend = () => {
      if (isConnected) {
        sendMessage({ type: 'host_create', winnerCount: data.winnerCount });
      } else {
        setTimeout(checkAndSend, 100);
      }
    };
    
    setTimeout(checkAndSend, 100);
  });

  // 接続後に自動でルーム作成
  useEffect(() => {
    if (isConnected && isCreating) {
      const data = createForm.getValues();
      sendMessage({ type: 'host_create', winnerCount: data.winnerCount });
    }
  }, [isConnected, isCreating, sendMessage, createForm]);

  // ルーム参加
  const handleJoinRoom = joinForm.handleSubmit(async (data) => {
    setError(null);
    setIsJoining(true);
    
    // ルームの存在確認
    try {
      const response = await fetch(`/api/room/${data.roomId}`);
      const result = await response.json();
      
      if (result.exists) {
        navigate({ to: '/room/$roomId', params: { roomId: data.roomId } });
      } else {
        setError('ルームが見つかりません');
        setIsJoining(false);
      }
    } catch {
      setError('ルームの確認に失敗しました');
      setIsJoining(false);
    }
  });

  return (
    <PartyBackground>
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        {/* タイトル */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white drop-shadow-lg mb-2 animate-pulse">
            BINGO PARTY!
          </h1>
          <p className="text-white/70">みんなでビンゴを楽しもう！</p>
        </div>

        <div className="w-full max-w-md space-y-6">
          {/* エラー表示 */}
          {error && (
            <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg text-center animate-shake">
              {error}
            </div>
          )}

          {/* ルーム作成 */}
          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-400" />
                ルームを作成
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="winnerCount" className="text-white">
                    勝者人数
                  </Label>
                  <Input
                    id="winnerCount"
                    type="number"
                    min={1}
                    max={100}
                    {...createForm.register('winnerCount', { valueAsNumber: true })}
                    className="bg-white/20 border-white/30 text-white placeholder:text-white/50"
                  />
                  {createForm.formState.errors.winnerCount && (
                    <p className="text-red-300 text-sm">
                      {createForm.formState.errors.winnerCount.message}
                    </p>
                  )}
                </div>
                
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white font-bold py-3"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      作成中...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      作成する
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* ルーム参加 */}
          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-green-400" />
                ルームに参加
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleJoinRoom} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="roomId" className="text-white">
                    ルームコード
                  </Label>
                  <Input
                    id="roomId"
                    type="text"
                    maxLength={4}
                    placeholder="4桁の数字"
                    {...joinForm.register('roomId')}
                    className="bg-white/20 border-white/30 text-white placeholder:text-white/50 text-center text-2xl tracking-widest font-mono"
                  />
                  {joinForm.formState.errors.roomId && (
                    <p className="text-red-300 text-sm">
                      {joinForm.formState.errors.roomId.message}
                    </p>
                  )}
                </div>
                
                <Button
                  type="submit"
                  disabled={isJoining}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3"
                >
                  {isJoining ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      確認中...
                    </>
                  ) : (
                    <>
                      <Users className="w-5 h-5 mr-2" />
                      参加する
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </PartyBackground>
  );
}
