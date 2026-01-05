/**
 * WebSocketメッセージハンドラー
 * 
 * クライアントからのメッセージを処理し、適切なレスポンスを返す
 */

import type { ServerWebSocket } from 'bun';
import type { ClientMessage, ServerMessage, WSConnection, RoomState, PlayerInfo } from './types';
import * as RoomManager from './roomManager';

/** WebSocket接続を管理するMap */
const connections = new Map<ServerWebSocket<WSConnection>, WSConnection>();

/** ルームごとの接続を管理 */
const roomConnections = new Map<string, Set<ServerWebSocket<WSConnection>>>();

/** ホスト接続を管理 */
const hostConnections = new Map<string, ServerWebSocket<WSConnection>>();

/**
 * WebSocket接続時の処理
 */
export function handleOpen(ws: ServerWebSocket<WSConnection>): void {
  try {
    const conn: WSConnection = {
      ws: ws as unknown as WebSocket,
      roomId: null,
      sessionId: null,
      role: null,
    };
    connections.set(ws, conn);
    console.log('WebSocket connected');
    // 接続確認のためのpingを送信
    ws.send(JSON.stringify({ type: 'ping' }));
  } catch (error) {
    console.error('Error in handleOpen:', error);
  }
}

/**
 * WebSocket切断時の処理
 */
export function handleClose(ws: ServerWebSocket<WSConnection>): void {
  const conn = connections.get(ws);
  if (!conn) return;
  
  const { roomId, sessionId, role } = conn;
  
  if (roomId) {
    // ルームの接続リストから削除
    const roomConns = roomConnections.get(roomId);
    if (roomConns) {
      roomConns.delete(ws);
      
      // 接続者が0になったらクリーンアップをスケジュール
      if (roomConns.size === 0) {
        roomConnections.delete(roomId);
        RoomManager.scheduleCleanup(roomId);
      }
    }
    
    // ホストの場合
    if (role === 'host') {
      hostConnections.delete(roomId);
      // 他の接続者にホスト切断を通知
      broadcastToRoom(roomId, { type: 'host_disconnected' }, ws);
    }
    
    // プレイヤーの場合
    if (role === 'player' && sessionId) {
      RoomManager.setPlayerConnected(roomId, sessionId, false);
      // プレイヤーリストを更新
      broadcastPlayerListUpdate(roomId);
    }
  }
  
  connections.delete(ws);
  console.log('WebSocket disconnected');
}

/**
 * WebSocketメッセージ受信時の処理
 */
export function handleMessage(ws: ServerWebSocket<WSConnection>, message: string | Buffer): void {
  let msg: ClientMessage;
  
  try {
    const messageStr = typeof message === 'string' ? message : message.toString();
    msg = JSON.parse(messageStr);
  } catch {
    sendError(ws, 'INVALID_MESSAGE', '無効なメッセージ形式です');
    return;
  }
  
  const conn = connections.get(ws);
  if (!conn) return;
  
  switch (msg.type) {
    case 'host_create':
      handleHostCreate(ws, conn, msg.winnerCount);
      break;
    case 'host_rejoin':
      handleHostRejoin(ws, conn, msg.roomId, msg.sessionId);
      break;
    case 'start_game':
      handleStartGame(ws, conn);
      break;
    case 'draw_number':
      handleDrawNumber(ws, conn);
      break;
    case 'reset_game':
      handleResetGame(ws, conn, msg.newCards);
      break;
    case 'end_room':
      handleEndRoom(ws, conn);
      break;
    case 'player_join':
      handlePlayerJoin(ws, conn, msg.roomId, msg.nickname);
      break;
    case 'player_rejoin':
      handlePlayerRejoin(ws, conn, msg.roomId, msg.sessionId);
      break;
    case 'display_join':
      handleDisplayJoin(ws, conn, msg.roomId);
      break;
    default:
      sendError(ws, 'INVALID_MESSAGE', '不明なメッセージタイプです');
  }
}

// =====================================
// ホスト用ハンドラー
// =====================================

function handleHostCreate(
  ws: ServerWebSocket<WSConnection>,
  conn: WSConnection,
  winnerCount: number
): void {
  const sessionId = crypto.randomUUID();
  const room = RoomManager.createRoom(sessionId, winnerCount);
  
  // 接続情報を更新
  conn.roomId = room.id;
  conn.sessionId = sessionId;
  conn.role = 'host';
  
  // ルーム接続に追加
  addToRoomConnections(room.id, ws);
  hostConnections.set(room.id, ws);
  
  // クリーンアップタイマーをキャンセル
  RoomManager.cancelCleanup(room.id);
  
  const roomState = RoomManager.getRoomState(room);
  roomState.hostConnected = true;
  
  send(ws, {
    type: 'host_created',
    roomId: room.id,
    sessionId,
    roomState,
  });
  
  console.log(`Room ${room.id} created by host`);
}

function handleHostRejoin(
  ws: ServerWebSocket<WSConnection>,
  conn: WSConnection,
  roomId: string,
  sessionId: string
): void {
  const room = RoomManager.getRoom(roomId);
  
  if (!room) {
    sendError(ws, 'ROOM_NOT_FOUND', 'ルームが見つかりません');
    return;
  }
  
  // セッションIDが一致するか確認
  if (room.hostSessionId !== sessionId) {
    // 新しいホストとして扱う
    const newSessionId = crypto.randomUUID();
    RoomManager.updateHostSession(roomId, newSessionId);
    conn.sessionId = newSessionId;
  } else {
    conn.sessionId = sessionId;
  }
  
  conn.roomId = roomId;
  conn.role = 'host';
  
  // 古いホスト接続があれば削除
  const oldHostWs = hostConnections.get(roomId);
  if (oldHostWs && oldHostWs !== ws) {
    const oldConn = connections.get(oldHostWs);
    if (oldConn) {
      oldConn.role = null;
    }
  }
  
  addToRoomConnections(roomId, ws);
  hostConnections.set(roomId, ws);
  RoomManager.cancelCleanup(roomId);
  
  const roomState = RoomManager.getRoomState(room);
  roomState.hostConnected = true;
  
  send(ws, {
    type: 'host_rejoined',
    roomState,
  });
  
  // 他の接続者にホスト接続を通知
  broadcastToRoom(roomId, { type: 'host_connected' }, ws);
  
  console.log(`Host rejoined room ${roomId}`);
}

function handleStartGame(ws: ServerWebSocket<WSConnection>, conn: WSConnection): void {
  if (!conn.roomId || conn.role !== 'host') {
    sendError(ws, 'NOT_HOST', 'ホストのみがゲームを開始できます');
    return;
  }
  
  const room = RoomManager.getRoom(conn.roomId);
  if (!room) {
    sendError(ws, 'ROOM_NOT_FOUND', 'ルームが見つかりません');
    return;
  }
  
  if (room.status !== 'waiting') {
    sendError(ws, 'GAME_ALREADY_STARTED', 'ゲームはすでに開始されています');
    return;
  }
  
  RoomManager.startGame(conn.roomId);
  broadcastToRoom(conn.roomId, { type: 'game_started' });
  
  console.log(`Game started in room ${conn.roomId}`);
}

function handleDrawNumber(ws: ServerWebSocket<WSConnection>, conn: WSConnection): void {
  if (!conn.roomId || conn.role !== 'host') {
    sendError(ws, 'NOT_HOST', 'ホストのみが番号を抽選できます');
    return;
  }
  
  const room = RoomManager.getRoom(conn.roomId);
  if (!room) {
    sendError(ws, 'ROOM_NOT_FOUND', 'ルームが見つかりません');
    return;
  }
  
  if (room.status !== 'playing') {
    sendError(ws, 'GAME_NOT_STARTED', 'ゲームが開始されていません');
    return;
  }
  
  const number = RoomManager.drawNextNumber(conn.roomId);
  if (number === null) {
    sendError(ws, 'ALL_NUMBERS_DRAWN', 'すべての番号が抽選されました');
    return;
  }
  
  // 番号を全員に通知
  broadcastToRoom(conn.roomId, {
    type: 'number_drawn',
    number,
    allDrawn: room.drawnNumbers,
  });
  
  // ビンゴチェック
  const newWinners = RoomManager.checkAllPlayersBingo(conn.roomId);
  
  // ルームの最新状態を取得（ビンゴチェック後に状態が変わる可能性がある）
  const updatedRoom = RoomManager.getRoom(conn.roomId);
  
  for (const winner of newWinners) {
    broadcastToRoom(conn.roomId, {
      type: 'bingo',
      winner,
      totalWinners: updatedRoom?.winners.length ?? 0,
      targetWinners: updatedRoom?.settings.winnerCount ?? 0,
    });
  }
  
  // ゲーム終了チェック
  if (updatedRoom?.status === 'finished') {
    broadcastToRoom(conn.roomId, {
      type: 'game_finished',
      winners: updatedRoom.winners,
    });
    console.log(`Game finished in room ${conn.roomId}`);
  }
  
  console.log(`Number ${number} drawn in room ${conn.roomId}`);
}

function handleResetGame(
  ws: ServerWebSocket<WSConnection>,
  conn: WSConnection,
  newCards: boolean
): void {
  if (!conn.roomId || conn.role !== 'host') {
    sendError(ws, 'NOT_HOST', 'ホストのみがゲームをリセットできます');
    return;
  }
  
  const room = RoomManager.getRoom(conn.roomId);
  if (!room) {
    sendError(ws, 'ROOM_NOT_FOUND', 'ルームが見つかりません');
    return;
  }
  
  RoomManager.resetGame(conn.roomId, newCards);
  
  // 各プレイヤーに新しいカードを送信（必要な場合）
  if (newCards) {
    const roomConns = roomConnections.get(conn.roomId);
    if (roomConns) {
      for (const clientWs of roomConns) {
        const clientConn = connections.get(clientWs);
        if (clientConn?.role === 'player' && clientConn.sessionId) {
          const player = RoomManager.getPlayer(conn.roomId, clientConn.sessionId);
          if (player) {
            send(clientWs, {
              type: 'game_reset',
              newCards: true,
              card: player.card,
            });
          }
        }
      }
    }
    // ホストとディスプレイにはカードなしで通知
    broadcastToRoom(conn.roomId, { type: 'game_reset', newCards: true }, undefined, ['host', 'display']);
  } else {
    broadcastToRoom(conn.roomId, { type: 'game_reset', newCards: false });
  }
  
  console.log(`Game reset in room ${conn.roomId} (newCards: ${newCards})`);
}

function handleEndRoom(ws: ServerWebSocket<WSConnection>, conn: WSConnection): void {
  if (!conn.roomId || conn.role !== 'host') {
    sendError(ws, 'NOT_HOST', 'ホストのみがルームを終了できます');
    return;
  }
  
  const roomId = conn.roomId;
  
  // 全員にルーム終了を通知
  broadcastToRoom(roomId, { type: 'room_closed' });
  
  // ルームを削除
  RoomManager.deleteRoom(roomId);
  hostConnections.delete(roomId);
  
  // 接続情報をクリア
  const roomConns = roomConnections.get(roomId);
  if (roomConns) {
    for (const clientWs of roomConns) {
      const clientConn = connections.get(clientWs);
      if (clientConn) {
        clientConn.roomId = null;
        clientConn.sessionId = null;
        clientConn.role = null;
      }
    }
    roomConnections.delete(roomId);
  }
  
  console.log(`Room ${roomId} ended by host`);
}

// =====================================
// プレイヤー用ハンドラー
// =====================================

function handlePlayerJoin(
  ws: ServerWebSocket<WSConnection>,
  conn: WSConnection,
  roomId: string,
  nickname: string
): void {
  const room = RoomManager.getRoom(roomId);
  
  if (!room) {
    sendError(ws, 'ROOM_NOT_FOUND', 'ルームが見つかりません');
    return;
  }
  
  const sessionId = crypto.randomUUID();
  const player = RoomManager.addPlayer(roomId, sessionId, nickname);
  
  if (!player) {
    sendError(ws, 'ROOM_NOT_FOUND', 'プレイヤーの追加に失敗しました');
    return;
  }
  
  conn.roomId = roomId;
  conn.sessionId = sessionId;
  conn.role = 'player';
  
  addToRoomConnections(roomId, ws);
  RoomManager.cancelCleanup(roomId);
  
  const roomState = RoomManager.getRoomState(room);
  roomState.hostConnected = hostConnections.has(roomId);
  
  send(ws, {
    type: 'player_joined',
    sessionId,
    card: player.card,
    roomState,
  });
  
  // 他の接続者にプレイヤーリスト更新を通知
  broadcastPlayerListUpdate(roomId, ws);
  
  console.log(`Player ${nickname} joined room ${roomId}`);
}

function handlePlayerRejoin(
  ws: ServerWebSocket<WSConnection>,
  conn: WSConnection,
  roomId: string,
  sessionId: string
): void {
  const room = RoomManager.getRoom(roomId);
  
  if (!room) {
    sendError(ws, 'ROOM_NOT_FOUND', 'ルームが見つかりません');
    return;
  }
  
  const player = RoomManager.getPlayer(roomId, sessionId);
  
  if (!player) {
    sendError(ws, 'INVALID_SESSION', 'セッションが見つかりません。新規参加してください');
    return;
  }
  
  // 接続状態を更新
  RoomManager.setPlayerConnected(roomId, sessionId, true);
  
  conn.roomId = roomId;
  conn.sessionId = sessionId;
  conn.role = 'player';
  
  addToRoomConnections(roomId, ws);
  RoomManager.cancelCleanup(roomId);
  
  const roomState = RoomManager.getRoomState(room);
  roomState.hostConnected = hostConnections.has(roomId);
  
  send(ws, {
    type: 'player_rejoined',
    card: player.card,
    roomState,
  });
  
  // 他の接続者にプレイヤーリスト更新を通知
  broadcastPlayerListUpdate(roomId, ws);
  
  console.log(`Player ${player.nickname} rejoined room ${roomId}`);
}

// =====================================
// ディスプレイ用ハンドラー
// =====================================

function handleDisplayJoin(
  ws: ServerWebSocket<WSConnection>,
  conn: WSConnection,
  roomId: string
): void {
  const room = RoomManager.getRoom(roomId);
  
  if (!room) {
    sendError(ws, 'ROOM_NOT_FOUND', 'ルームが見つかりません');
    return;
  }
  
  conn.roomId = roomId;
  conn.sessionId = null;
  conn.role = 'display';
  
  addToRoomConnections(roomId, ws);
  RoomManager.cancelCleanup(roomId);
  
  const roomState = RoomManager.getRoomState(room);
  roomState.hostConnected = hostConnections.has(roomId);
  
  send(ws, {
    type: 'display_joined',
    roomState,
  });
  
  console.log(`Display joined room ${roomId}`);
}

// =====================================
// ユーティリティ関数
// =====================================

function send(ws: ServerWebSocket<WSConnection>, message: ServerMessage): void {
  ws.send(JSON.stringify(message));
}

function sendError(
  ws: ServerWebSocket<WSConnection>,
  code: import('./types').ErrorCode,
  message: string
): void {
  send(ws, { type: 'error', code, message });
}

function addToRoomConnections(roomId: string, ws: ServerWebSocket<WSConnection>): void {
  let roomConns = roomConnections.get(roomId);
  if (!roomConns) {
    roomConns = new Set();
    roomConnections.set(roomId, roomConns);
  }
  roomConns.add(ws);
}

function broadcastToRoom(
  roomId: string,
  message: ServerMessage,
  exclude?: ServerWebSocket<WSConnection>,
  onlyRoles?: Array<'host' | 'player' | 'display'>
): void {
  const roomConns = roomConnections.get(roomId);
  if (!roomConns) return;
  
  for (const clientWs of roomConns) {
    if (exclude && clientWs === exclude) continue;
    
    const conn = connections.get(clientWs);
    if (!conn) continue;
    
    if (onlyRoles && conn.role && !onlyRoles.includes(conn.role)) continue;
    
    send(clientWs, message);
  }
}

function broadcastPlayerListUpdate(
  roomId: string,
  exclude?: ServerWebSocket<WSConnection>
): void {
  const room = RoomManager.getRoom(roomId);
  if (!room) return;
  
  const players: PlayerInfo[] = Array.from(room.players.values()).map(p => ({
    nickname: p.nickname,
    isConnected: p.isConnected,
    hasBingo: p.hasBingo,
  }));
  
  broadcastToRoom(
    roomId,
    {
      type: 'player_list_updated',
      players,
      playerCount: players.length,
    },
    exclude
  );
}

/**
 * WebSocketハンドラーをエクスポート（Bun.serve用）
 */
export const websocket = {
  open: handleOpen,
  close: handleClose,
  message: handleMessage,
};
