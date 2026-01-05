/**
 * ルーム管理モジュール
 * 
 * ルームのCRUD操作と10分間のクリーンアップタイマーを管理
 */

import { generateCard, generateRoomCode, checkBingo, drawNumber, TOTAL_NUMBERS } from '../lib/bingo';
import type { Room, Player, RoomState, PlayerInfo, WinnerInfo, RoomSettings } from './types';

/** ルームを保持するMap */
const rooms = new Map<string, Room>();

/** クリーンアップまでの時間（ミリ秒） */
const CLEANUP_DELAY = 10 * 60 * 1000; // 10分

/**
 * ルームをクライアント公開用の状態に変換
 */
export function getRoomState(room: Room): RoomState {
  const players: PlayerInfo[] = Array.from(room.players.values()).map(p => ({
    nickname: p.nickname,
    isConnected: p.isConnected,
    hasBingo: p.hasBingo,
  }));
  
  // ホストが接続中かどうかを確認
  // ホストはplayersには含まれないため、別途管理が必要
  // ここではhostConnectedフラグを別途設定する必要がある
  
  return {
    roomId: room.id,
    status: room.status,
    drawnNumbers: room.drawnNumbers,
    players,
    winners: room.winners,
    settings: room.settings,
    hostConnected: false, // wsHandlerで更新される
  };
}

/**
 * 新しいルームを作成
 */
export function createRoom(hostSessionId: string, winnerCount: number): Room {
  let roomId: string;
  
  // 重複しないルームコードを生成
  do {
    roomId = generateRoomCode();
  } while (rooms.has(roomId));
  
  const room: Room = {
    id: roomId,
    hostSessionId,
    settings: {
      winnerCount: Math.max(1, Math.min(100, winnerCount)),
    },
    status: 'waiting',
    drawnNumbers: [],
    players: new Map(),
    winners: [],
    lastActivity: Date.now(),
  };
  
  rooms.set(roomId, room);
  return room;
}

/**
 * ルームを取得
 */
export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId);
}

/**
 * ルームが存在するか確認
 */
export function roomExists(roomId: string): boolean {
  return rooms.has(roomId);
}

/**
 * プレイヤーをルームに追加
 */
export function addPlayer(roomId: string, sessionId: string, nickname: string): Player | null {
  const room = rooms.get(roomId);
  if (!room) return null;
  
  // すでに存在する場合は既存のプレイヤーを返す
  if (room.players.has(sessionId)) {
    const player = room.players.get(sessionId)!;
    player.isConnected = true;
    return player;
  }
  
  const player: Player = {
    sessionId,
    nickname,
    card: generateCard(),
    isConnected: true,
    hasBingo: false,
  };
  
  room.players.set(sessionId, player);
  room.lastActivity = Date.now();
  
  return player;
}

/**
 * プレイヤーを取得
 */
export function getPlayer(roomId: string, sessionId: string): Player | undefined {
  const room = rooms.get(roomId);
  if (!room) return undefined;
  return room.players.get(sessionId);
}

/**
 * プレイヤーの接続状態を更新
 */
export function setPlayerConnected(roomId: string, sessionId: string, connected: boolean): void {
  const room = rooms.get(roomId);
  if (!room) return;
  
  const player = room.players.get(sessionId);
  if (player) {
    player.isConnected = connected;
    room.lastActivity = Date.now();
  }
}

/**
 * ゲームを開始
 */
export function startGame(roomId: string): boolean {
  const room = rooms.get(roomId);
  if (!room || room.status !== 'waiting') return false;
  
  room.status = 'playing';
  room.lastActivity = Date.now();
  return true;
}

/**
 * 番号を抽選
 */
export function drawNextNumber(roomId: string): number | null {
  const room = rooms.get(roomId);
  if (!room || room.status !== 'playing') return null;
  
  const number = drawNumber(room.drawnNumbers);
  if (number === null) return null;
  
  room.drawnNumbers.push(number);
  room.lastActivity = Date.now();
  
  return number;
}

/**
 * 全プレイヤーのビンゴ状態をチェックし、新しい勝者を返す
 */
export function checkAllPlayersBingo(roomId: string): WinnerInfo[] {
  const room = rooms.get(roomId);
  if (!room) return [];
  
  const newWinners: WinnerInfo[] = [];
  
  for (const player of room.players.values()) {
    if (player.hasBingo) continue; // すでにビンゴ済み
    
    if (checkBingo(player.card, room.drawnNumbers)) {
      player.hasBingo = true;
      const rank = room.winners.length + 1;
      const winner: WinnerInfo = {
        sessionId: player.sessionId,
        nickname: player.nickname,
        rank,
      };
      room.winners.push(winner);
      newWinners.push(winner);
    }
  }
  
  // ゲーム終了条件をチェック
  // 1. 勝者が目標人数に達した
  // 2. 全プレイヤーがビンゴした
  // 3. 全ての番号が出た
  const allPlayersBingo = room.players.size > 0 && 
    Array.from(room.players.values()).every(p => p.hasBingo);
  const allNumbersDrawn = room.drawnNumbers.length >= TOTAL_NUMBERS;
  
  if (room.winners.length >= room.settings.winnerCount || allPlayersBingo || allNumbersDrawn) {
    room.status = 'finished';
  }
  
  room.lastActivity = Date.now();
  return newWinners;
}

/**
 * ゲームをリセット
 */
export function resetGame(roomId: string, newCards: boolean): void {
  const room = rooms.get(roomId);
  if (!room) return;
  
  room.status = 'waiting';
  room.drawnNumbers = [];
  room.winners = [];
  
  // プレイヤーのビンゴ状態をリセット
  for (const player of room.players.values()) {
    player.hasBingo = false;
    if (newCards) {
      player.card = generateCard();
    }
  }
  
  room.lastActivity = Date.now();
}

/**
 * ルームを削除
 */
export function deleteRoom(roomId: string): void {
  const room = rooms.get(roomId);
  if (room?.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
  }
  rooms.delete(roomId);
}

/**
 * クリーンアップタイマーをスケジュール
 */
export function scheduleCleanup(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  
  // 既存のタイマーをクリア
  if (room.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
  }
  
  room.cleanupTimer = setTimeout(() => {
    console.log(`Room ${roomId} cleaned up due to inactivity`);
    deleteRoom(roomId);
  }, CLEANUP_DELAY);
}

/**
 * クリーンアップタイマーをキャンセル
 */
export function cancelCleanup(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  
  if (room.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = undefined;
  }
}

/**
 * ルームの接続者数を取得（ホストを含まない）
 */
export function getConnectedPlayerCount(roomId: string): number {
  const room = rooms.get(roomId);
  if (!room) return 0;
  
  let count = 0;
  for (const player of room.players.values()) {
    if (player.isConnected) count++;
  }
  return count;
}

/**
 * ホストのセッションIDを更新（再接続時）
 */
export function updateHostSession(roomId: string, newSessionId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  
  room.hostSessionId = newSessionId;
  room.lastActivity = Date.now();
}

/**
 * 設定を更新
 */
export function updateSettings(roomId: string, settings: Partial<RoomSettings>): void {
  const room = rooms.get(roomId);
  if (!room) return;
  
  if (settings.winnerCount !== undefined) {
    room.settings.winnerCount = Math.max(1, Math.min(100, settings.winnerCount));
  }
  
  room.lastActivity = Date.now();
}

/**
 * デバッグ用: 全ルームを取得
 */
export function getAllRooms(): Map<string, Room> {
  return rooms;
}
