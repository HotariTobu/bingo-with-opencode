/**
 * ゲーム状態を管理するフック
 */

import { useState, useCallback, useEffect } from 'react';
import type { RoomState, ServerMessage, ClientMessage, SessionData } from '../server/types';
import { useWebSocket } from './useWebSocket';
import { useSession } from './useSession';

interface UseGameStateOptions {
  roomId: string | null;
  role: 'host' | 'player' | 'display';
  onBingo?: (nickname: string, rank: number) => void;
  onGameFinished?: (winners: Array<{ nickname: string; rank: number }>) => void;
  onRoomClosed?: () => void;
  onError?: (message: string) => void;
}

interface UseGameStateReturn {
  // 状態
  roomState: RoomState | null;
  myCard: number[][] | null;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  sessionId: string | null;
  needsNickname: boolean;
  
  // アクション
  connect: () => void;
  disconnect: () => void;
  
  // ホスト用アクション
  createRoom: (winnerCount: number) => void;
  startGame: () => void;
  drawNumber: () => void;
  resetGame: (newCards: boolean) => void;
  endRoom: () => void;
  
  // プレイヤー用アクション
  joinRoom: (nickname: string) => void;
}

export function useGameState(options: UseGameStateOptions): UseGameStateReturn {
  const { roomId, role, onBingo, onGameFinished, onRoomClosed, onError } = options;
  
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [myCard, setMyCard] = useState<number[][] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [needsNickname, setNeedsNickname] = useState(false);
  const [pendingAction, setPendingAction] = useState<'host_rejoin' | 'host_create' | 'player_rejoin' | 'display_join' | null>(null);
  
  const { getSession, saveSession, clearSession } = useSession(roomId);
  
  // メッセージハンドラー
  const handleMessage = useCallback((message: ServerMessage) => {
    setIsLoading(false);
    
    switch (message.type) {
      // ホスト用レスポンス
      case 'host_created':
        setRoomState(message.roomState);
        setSessionId(message.sessionId);
        if (roomId) {
          saveSession({
            roomId,
            sessionId: message.sessionId,
            role: 'host',
          });
        }
        break;
        
      case 'host_rejoined':
        setRoomState(message.roomState);
        break;
        
      // プレイヤー用レスポンス
      case 'player_joined':
        setRoomState(message.roomState);
        setMyCard(message.card);
        setSessionId(message.sessionId);
        setNeedsNickname(false);
        if (roomId) {
          const session = getSession();
          saveSession({
            roomId,
            sessionId: message.sessionId,
            role: 'player',
            nickname: session?.nickname,
            card: message.card,
          });
        }
        break;
        
      case 'player_rejoined':
        setRoomState(message.roomState);
        setMyCard(message.card);
        setNeedsNickname(false);
        break;
        
      // ディスプレイ用レスポンス
      case 'display_joined':
        setRoomState(message.roomState);
        break;
        
      // ルーム更新
      case 'player_list_updated':
        setRoomState(prev => prev ? {
          ...prev,
          players: message.players,
        } : null);
        break;
        
      case 'host_connected':
        setRoomState(prev => prev ? { ...prev, hostConnected: true } : null);
        break;
        
      case 'host_disconnected':
        setRoomState(prev => prev ? { ...prev, hostConnected: false } : null);
        break;
        
      // ゲーム進行
      case 'game_started':
        setRoomState(prev => prev ? { ...prev, status: 'playing' } : null);
        break;
        
      case 'number_drawn':
        setRoomState(prev => prev ? {
          ...prev,
          drawnNumbers: message.allDrawn,
        } : null);
        break;
        
      case 'bingo':
        setRoomState(prev => prev ? {
          ...prev,
          winners: [...prev.winners, message.winner],
          players: prev.players.map(p => 
            p.nickname === message.winner.nickname 
              ? { ...p, hasBingo: true }
              : p
          ),
        } : null);
        onBingo?.(message.winner.nickname, message.winner.rank);
        break;
        
      case 'game_finished':
        setRoomState(prev => prev ? {
          ...prev,
          status: 'finished',
          winners: message.winners,
        } : null);
        onGameFinished?.(message.winners.map(w => ({ 
          nickname: w.nickname, 
          rank: w.rank 
        })));
        break;
        
      case 'game_reset':
        setRoomState(prev => prev ? {
          ...prev,
          status: 'waiting',
          drawnNumbers: [],
          winners: [],
          players: prev.players.map(p => ({ ...p, hasBingo: false })),
        } : null);
        if (message.card) {
          setMyCard(message.card);
          // カードを更新
          const session = getSession();
          if (session) {
            saveSession({ ...session, card: message.card });
          }
        }
        break;
        
      case 'room_closed':
        clearSession();
        onRoomClosed?.();
        break;
        
      case 'error':
        setError(message.message);
        onError?.(message.message);
        
        // セッションが無効な場合はニックネーム入力を促す
        if (message.code === 'INVALID_SESSION') {
          setNeedsNickname(true);
          clearSession();
        }
        break;
    }
  }, [roomId, getSession, saveSession, clearSession, onBingo, onGameFinished, onRoomClosed, onError]);
  
  const { isConnected, connect, disconnect, sendMessage } = useWebSocket({
    onMessage: handleMessage,
    onConnect: () => {
      // 接続後に再参加アクションを設定
      console.log('[useGameState] onConnect called, role:', role, 'roomId:', roomId);
      if (role === 'host' && roomId) {
        const session = getSession();
        console.log('[useGameState] host session:', session);
        if (session?.role === 'host' && session.sessionId) {
          console.log('[useGameState] setting pending action to host_rejoin');
          setPendingAction('host_rejoin');
        } else {
          console.log('[useGameState] no host session, setting loading to false');
          setIsLoading(false);
        }
      } else if (role === 'player' && roomId) {
        const session = getSession();
        console.log('[useGameState] player session:', session);
        if (session?.role === 'player' && session.sessionId) {
          setPendingAction('player_rejoin');
        } else {
          setNeedsNickname(true);
          setIsLoading(false);
        }
      } else if (role === 'display' && roomId) {
        setPendingAction('display_join');
      }
    },
    onDisconnect: () => {
      // 切断時の処理
    },
  });
  
  // 接続後にペンディングアクションを実行
  useEffect(() => {
    if (isConnected && pendingAction) {
      const session = getSession();
      
      switch (pendingAction) {
        case 'host_rejoin':
          if (session?.sessionId) {
            sendMessage({
              type: 'host_rejoin',
              roomId: roomId!,
              sessionId: session.sessionId,
            });
          }
          break;
        case 'player_rejoin':
          if (session?.sessionId) {
            sendMessage({
              type: 'player_rejoin',
              roomId: roomId!,
              sessionId: session.sessionId,
            });
          }
          break;
        case 'display_join':
          sendMessage({
            type: 'display_join',
            roomId: roomId!,
          });
          break;
      }
      
      setPendingAction(null);
    }
  }, [isConnected, pendingAction, roomId, getSession, sendMessage]);
  
  // 初期化時にセッションをチェック
  useEffect(() => {
    if (role === 'player' && roomId) {
      const session = getSession();
      if (session?.card) {
        setMyCard(session.card);
      }
      if (session?.sessionId) {
        setSessionId(session.sessionId);
      }
    }
  }, [role, roomId, getSession]);
  
  // ホスト用アクション
  const createRoom = useCallback((winnerCount: number) => {
    sendMessage({
      type: 'host_create',
      winnerCount,
    });
  }, [sendMessage]);
  
  const startGame = useCallback(() => {
    sendMessage({ type: 'start_game' });
  }, [sendMessage]);
  
  const drawNumber = useCallback(() => {
    sendMessage({ type: 'draw_number' });
  }, [sendMessage]);
  
  const resetGame = useCallback((newCards: boolean) => {
    sendMessage({ type: 'reset_game', newCards });
  }, [sendMessage]);
  
  const endRoom = useCallback(() => {
    sendMessage({ type: 'end_room' });
  }, [sendMessage]);
  
  // プレイヤー用アクション
  const joinRoom = useCallback((nickname: string) => {
    if (!roomId) return;
    
    // ニックネームを保存
    saveSession({
      roomId,
      sessionId: '',
      role: 'player',
      nickname,
    });
    
    sendMessage({
      type: 'player_join',
      roomId,
      nickname,
    });
  }, [roomId, sendMessage, saveSession]);
  
  return {
    roomState,
    myCard,
    isConnected,
    isLoading,
    error,
    sessionId,
    needsNickname,
    connect,
    disconnect,
    createRoom,
    startGame,
    drawNumber,
    resetGame,
    endRoom,
    joinRoom,
  };
}
