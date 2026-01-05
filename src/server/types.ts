// =====================================
// Room & Player Types
// =====================================

/** ルームの状態 */
export type RoomStatus = 'waiting' | 'playing' | 'finished';

/** ルーム設定 */
export interface RoomSettings {
  winnerCount: number;
}

/** プレイヤー情報（サーバー内部用） */
export interface Player {
  sessionId: string;
  nickname: string;
  card: number[][];
  isConnected: boolean;
  hasBingo: boolean;
}

/** 勝者情報 */
export interface WinnerInfo {
  sessionId: string;
  nickname: string;
  rank: number;
}

/** ルーム情報（サーバー内部用） */
export interface Room {
  id: string;
  hostSessionId: string;
  settings: RoomSettings;
  status: RoomStatus;
  drawnNumbers: number[];
  players: Map<string, Player>;
  winners: WinnerInfo[];
  lastActivity: number;
  cleanupTimer?: Timer;
}

/** プレイヤー情報（クライアント公開用） */
export interface PlayerInfo {
  nickname: string;
  isConnected: boolean;
  hasBingo: boolean;
}

/** ルーム状態（クライアント公開用） */
export interface RoomState {
  roomId: string;
  status: RoomStatus;
  drawnNumbers: number[];
  players: PlayerInfo[];
  winners: WinnerInfo[];
  settings: RoomSettings;
  hostConnected: boolean;
}

// =====================================
// WebSocket Message Types
// =====================================

/** クライアント → サーバー メッセージ */
export type ClientMessage =
  // ホスト用
  | { type: 'host_create'; winnerCount: number }
  | { type: 'host_rejoin'; roomId: string; sessionId: string }
  | { type: 'start_game' }
  | { type: 'draw_number' }
  | { type: 'reset_game'; newCards: boolean }
  | { type: 'end_room' }
  // 参加者用
  | { type: 'player_join'; roomId: string; nickname: string }
  | { type: 'player_rejoin'; roomId: string; sessionId: string }
  // 観戦用
  | { type: 'display_join'; roomId: string };

/** サーバー → クライアント メッセージ */
export type ServerMessage =
  // 接続応答
  | { type: 'host_created'; roomId: string; sessionId: string; roomState: RoomState }
  | { type: 'host_rejoined'; roomState: RoomState }
  | { type: 'player_joined'; sessionId: string; card: number[][]; roomState: RoomState }
  | { type: 'player_rejoined'; card: number[][]; roomState: RoomState }
  | { type: 'display_joined'; roomState: RoomState }
  // ルーム更新
  | { type: 'player_list_updated'; players: PlayerInfo[]; playerCount: number }
  | { type: 'host_connected' }
  | { type: 'host_disconnected' }
  // ゲーム進行
  | { type: 'game_started' }
  | { type: 'number_drawn'; number: number; allDrawn: number[] }
  | { type: 'bingo'; winner: WinnerInfo; totalWinners: number; targetWinners: number }
  | { type: 'game_finished'; winners: WinnerInfo[] }
  | { type: 'game_reset'; newCards: boolean; card?: number[][] }
  | { type: 'room_closed' }
  // エラー
  | { type: 'error'; code: ErrorCode; message: string };

/** エラーコード */
export type ErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'INVALID_SESSION'
  | 'NOT_HOST'
  | 'GAME_NOT_STARTED'
  | 'GAME_ALREADY_STARTED'
  | 'GAME_FINISHED'
  | 'ALL_NUMBERS_DRAWN'
  | 'INVALID_MESSAGE';

// =====================================
// LocalStorage Session Types
// =====================================

/** セッションデータ（LocalStorage保存用） */
export interface SessionData {
  roomId: string;
  sessionId: string;
  role: 'host' | 'player';
  nickname?: string;
  card?: number[][];
}

// =====================================
// WebSocket Connection Types
// =====================================

/** WebSocket接続情報 */
export interface WSConnection {
  ws: WebSocket;
  roomId: string | null;
  sessionId: string | null;
  role: 'host' | 'player' | 'display' | null;
}
