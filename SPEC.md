# Bingo Party - 仕様書

## 概要

マルチプレイヤー対応のビンゴゲームWebアプリケーション。
ホストがセッションを作成し、参加者がルームコードまたはURLで参加する形式。

## 技術スタック

- **ランタイム**: Bun
- **フロントエンド**: React 19 + TypeScript
- **スタイリング**: Tailwind CSS 4 + shadcn/ui
- **リアルタイム通信**: WebSocket (Bun.serve() 内蔵)
- **データ保持**: メモリ内（永続化なし）

---

## 技術スタック詳細

### パッケージ一覧

#### 既存パッケージ
| パッケージ | バージョン | 用途 |
|-----------|-----------|------|
| react | ^19 | UIライブラリ |
| react-dom | ^19 | React DOM |
| tailwindcss | ^4.1.11 | CSSフレームワーク |
| @radix-ui/react-* | 各種 | shadcn/ui基盤 |
| lucide-react | ^0.545.0 | アイコン |
| class-variance-authority | ^0.7.1 | CSS variant管理 |
| clsx | ^2.1.1 | クラス名結合 |
| tailwind-merge | ^3.3.1 | Tailwindクラスマージ |

#### 追加パッケージ
| パッケージ | 用途 |
|-----------|------|
| @tanstack/react-router | 型安全なルーティング |
| canvas-confetti | 紙吹雪エフェクト |
| react-hook-form | フォーム管理 |
| zod | スキーマバリデーション |
| @hookform/resolvers | Zod + React Hook Form統合 |
| @types/canvas-confetti | 型定義（dev） |

### インストールコマンド
```bash
bun add @tanstack/react-router canvas-confetti react-hook-form zod @hookform/resolvers
bun add -d @types/canvas-confetti
```

### ルーティング（TanStack Router - Code-based）

```typescript
// src/routes.tsx
import { createRouter, createRoute, createRootRoute } from '@tanstack/react-router';
import { HomePage } from './pages/HomePage';
import { PlayerPage } from './pages/PlayerPage';
import { HostPage } from './pages/HostPage';
import { DisplayPage } from './pages/DisplayPage';

const rootRoute = createRootRoute();

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
});

const playerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/room/$roomId',
  component: PlayerPage,
});

const hostRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/room/$roomId/host',
  component: HostPage,
});

const displayRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/room/$roomId/display',
  component: DisplayPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  playerRoute,
  hostRoute,
  displayRoute,
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
```

### 状態管理（React Context）

```typescript
// src/contexts/GameContext.tsx
interface GameContextValue {
  // 状態
  roomState: RoomState | null;
  myCard: number[][] | null;
  isConnected: boolean;
  error: string | null;
  
  // WebSocketアクション
  sendMessage: (msg: ClientMessage) => void;
  connect: (roomId: string) => void;
  disconnect: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within GameProvider');
  }
  return context;
}
```

### フォームスキーマ（Zod）

```typescript
// src/lib/schemas.ts
import { z } from 'zod';

// ルーム作成フォーム
export const createRoomSchema = z.object({
  winnerCount: z.number().min(1).max(100).default(3),
});
export type CreateRoomInput = z.infer<typeof createRoomSchema>;

// ルーム参加フォーム（ホームから）
export const joinRoomSchema = z.object({
  roomId: z.string().length(4).regex(/^\d{4}$/, 'ルームコードは4桁の数字です'),
});
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;

// ニックネーム入力フォーム
export const nicknameSchema = z.object({
  nickname: z.string().min(1, 'ニックネームを入力してください').max(20, '20文字以内で入力してください'),
});
export type NicknameInput = z.infer<typeof nicknameSchema>;
```

### UUID生成

```typescript
// セッションID生成（サーバー・クライアント共通）
const sessionId = crypto.randomUUID();
```

---

## URL構成

| URL | 画面 | デバイス | 役割 |
|-----|------|----------|------|
| `/` | ホームページ | 共通 | ルーム作成/参加選択 |
| `/room/:roomId` | 参加者画面 | スマホ | ビンゴカード表示、自動マーク |
| `/room/:roomId/host` | ホスト画面 | スマホ | ゲーム進行（抽選、リセット等） |
| `/room/:roomId/display` | 観戦画面 | PC/プロジェクター | 全体状態表示（読み取り専用） |

---

## ユーザーロール

### ホスト
- ゲームの進行役（ビンゴには参加しない）
- ニックネーム入力不要
- 操作可能:
  - ルーム作成（勝者人数設定）
  - ゲーム開始
  - 番号抽選（自動抽選ボタン）
  - ゲームリセット（同じカード/新しいカード）
  - ルーム終了

### 参加者
- ビンゴゲームに参加
- 初回のみニックネーム入力（LocalStorageで記憶）
- 操作:
  - ルーム参加
  - カードの確認（マークは自動）

### 観戦者（ディスプレイ）
- 読み取り専用
- 認証不要
- 大画面での全体状態表示用

---

## ビンゴカード仕様

### 番号範囲（標準ルール）
| 列 | 範囲 |
|----|------|
| B | 1-15 |
| I | 16-30 |
| N | 31-45 |
| G | 46-60 |
| O | 61-75 |

### カード構成
- 5x5のグリッド
- 中央（3行目3列目）はFREE（常にマーク済み）
- 各列に5つの数字（重複なし、ランダム）
- 参加者ごとに異なるカードを自動生成

### 勝利条件
- 縦・横・斜めのいずれか1列が揃えばビンゴ
- 自動検出（参加者の操作不要）

---

## ゲームフロー

### 1. ルーム作成
1. ホストがホームページで「ルームを作成」
2. 勝者人数を設定（デフォルト: 3人）
3. 4桁のルームコードが発行される
4. ホストは `/room/:roomId/host` に遷移

### 2. 参加者の参加
1. 参加者がルームコードまたはURLでアクセス
2. 初回はニックネームを入力
3. ビンゴカードが自動生成される
4. ゲーム開始を待機

### 3. ゲーム進行
1. ホストが「ゲーム開始」ボタンを押す
2. ホストが「次の番号を抽選」ボタンを押す
3. 番号が全員に同期される
4. 参加者のカードが自動的にマークされる
5. ビンゴ達成者が出ると自動検出・通知
6. 指定人数の勝者が出るまで続行

### 4. ゲーム終了
1. 指定人数の勝者が揃うとゲーム終了
2. ホストが次のアクションを選択:
   - 同じカードで再プレイ
   - 新しいカードで再プレイ
   - ルームを終了

---

## 再接続仕様

### LocalStorage
- ルームごとにセッション情報を保存
- キー: `bingo_session_${roomId}`

### 保存データ
```typescript
interface SessionData {
  roomId: string;
  sessionId: string;
  role: 'host' | 'player';
  nickname?: string;      // 参加者のみ
  card?: number[][];      // 参加者のみ
}
```

### 再接続フロー

| 画面 | LocalStorageあり | LocalStorageなし |
|------|-----------------|------------------|
| `/room/:roomId` | 自動接続（参加者） | ニックネーム入力→参加 |
| `/room/:roomId/host` | 自動接続（ホスト） | 新規ホストとして接続 |
| `/room/:roomId/display` | 認証不要 | 認証不要 |

### ホスト不在時
- 参加者画面: 「ホストが不在です」と表示して待機
- 観戦画面: 現在の状態を表示（操作不可）

---

## ルーム管理

### ルームコード
- 4桁の数字（0000-9999）
- ランダム生成、重複チェック

### クリーンアップ
- ルームに接続者が0人になってから10分経過で削除
- タイマーは接続者がいる間はキャンセル

### ニックネーム
- ルーム単位（他のルームには引き継がない）
- 同じルーム内で重複可能

---

## データ構造

### サーバー側

```typescript
// ルーム
interface Room {
  id: string;                    // 4桁ルームコード
  hostSessionId: string;         // ホストのセッションID
  settings: {
    winnerCount: number;         // 勝者人数（デフォルト3）
  };
  status: 'waiting' | 'playing' | 'finished';
  drawnNumbers: number[];        // 抽選済み番号
  players: Map<string, Player>;  // sessionId -> Player
  winners: WinnerInfo[];         // 勝者一覧（順番）
  lastActivity: number;          // 最終アクティビティ
  cleanupTimer?: Timer;          // 10分後削除タイマー
}

// プレイヤー
interface Player {
  sessionId: string;
  nickname: string;
  card: number[][];              // 5x5ビンゴカード
  isConnected: boolean;
  hasBingo: boolean;
}

// 勝者情報
interface WinnerInfo {
  sessionId: string;
  nickname: string;
  rank: number;                  // 順位
}

// クライアントに送信するルーム状態
interface RoomState {
  roomId: string;
  status: 'waiting' | 'playing' | 'finished';
  drawnNumbers: number[];
  players: PlayerInfo[];         // 公開情報のみ
  winners: WinnerInfo[];
  settings: { winnerCount: number };
  hostConnected: boolean;
}

interface PlayerInfo {
  nickname: string;
  isConnected: boolean;
  hasBingo: boolean;
}
```

---

## WebSocketメッセージ

### クライアント → サーバー

```typescript
type ClientMessage =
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
```

### サーバー → クライアント

```typescript
type ServerMessage =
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
  | { type: 'error'; code: string; message: string };
```

---

## ファイル構成

```
src/
├── index.ts                    # Bunサーバー（WebSocket + ルーティング）
├── index.html                  # エントリーHTML
├── index.css                   # グローバルスタイル + アニメーション
├── frontend.tsx                # Reactエントリーポイント
├── App.tsx                     # メインアプリ（RouterProvider）
├── routes.tsx                  # TanStack Router ルート定義
│
├── server/
│   ├── types.ts                # 共通型定義
│   ├── roomManager.ts          # ルーム管理（CRUD、クリーンアップ）
│   └── wsHandler.ts            # WebSocketメッセージハンドリング
│
├── contexts/
│   └── GameContext.tsx         # ゲーム状態Context
│
├── lib/
│   ├── utils.ts                # 既存ユーティリティ
│   ├── bingo.ts                # ビンゴカード生成、判定ロジック
│   └── schemas.ts              # Zodスキーマ定義
│
├── hooks/
│   ├── useSession.ts           # LocalStorage管理
│   ├── useWebSocket.ts         # WebSocket接続管理
│   └── useGameState.ts         # ゲーム状態管理
│
├── pages/
│   ├── HomePage.tsx            # / - ルーム作成/参加
│   ├── PlayerPage.tsx          # /room/:roomId - 参加者画面
│   ├── HostPage.tsx            # /room/:roomId/host - ホスト画面
│   └── DisplayPage.tsx         # /room/:roomId/display - 観戦画面
│
└── components/
    ├── ui/                     # 既存shadcn/ui
    ├── BingoCard.tsx           # 5x5ビンゴカード
    ├── BingoCell.tsx           # 個別セル（マークアニメーション）
    ├── NumberSlot.tsx          # 現在の番号（スロット風）
    ├── DrawnNumbers.tsx        # 抽選済み番号一覧（B/I/N/G/O分類）
    ├── PlayerList.tsx          # 参加者一覧
    ├── WinnerBanner.tsx        # 勝者表示
    ├── Confetti.tsx            # 紙吹雪エフェクト
    ├── GameEndDialog.tsx       # ゲーム終了ダイアログ
    └── PartyBackground.tsx     # 派手な背景
```

---

## デザイン仕様

### コンセプト
パーティ向けの派手なデザイン

### カラーパレット
- **背景**: グラデーション（紫 → ピンク → オレンジ）
- **カード**: 白背景 + カラフルなボーダー
- **ボタン**: ネオンカラー（緑、ピンク、イエロー）
- **テキスト**: 白 + シャドウ

### アニメーション

| アニメーション | トリガー | 説明 |
|---------------|---------|------|
| `slot-spin` | 番号抽選時 | 数字がスロット風に回転して停止 |
| `cell-mark` | セルがマークされた時 | ポップ + 光るエフェクト |
| `pulse-glow` | 現在の番号表示 | 脈動する光 |
| `bingo-celebration` | ビンゴ達成時 | 紙吹雪 + 画面全体のエフェクト |
| `winner-slide-in` | 勝者追加時 | 横からスライドイン |
| `fade-in` | 参加者入室時 | フェードイン |
| `shake` | エラー時 | 左右に揺れる |

### レスポンシブ対応
- ホスト画面: スマホ最適化
- 参加者画面: スマホ最適化
- 観戦画面: PC/プロジェクター最適化

---

## 画面設計

### ホームページ (`/`)

```
┌─────────────────────────────────────────┐
│                                         │
│         BINGO PARTY!                    │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │  ルームを作成                    │   │
│  │                                 │   │
│  │  勝者人数: [ 3 ▼ ]              │   │
│  │                                 │   │
│  │  [ 作成する ]                   │   │
│  └─────────────────────────────────┘   │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │  ルームに参加                    │   │
│  │                                 │   │
│  │  ルームコード: [_ _ _ _]         │   │
│  │                                 │   │
│  │  [ 参加する ]                   │   │
│  └─────────────────────────────────┘   │
│                                         │
└─────────────────────────────────────────┘
```

### ホスト画面 (`/room/:roomId/host`)

#### 待機中
```
┌─────────────────────────────────────────┐
│  BINGO              Room: 1234          │
├─────────────────────────────────────────┤
│                                         │
│  共有リンク                             │
│  ┌─────────────────────────────────┐   │
│  │ https://xxx/room/1234  [コピー] │   │
│  └─────────────────────────────────┘   │
│                                         │
│  参加者 (3人)                           │
│  ┌─────────────────────────────────┐   │
│  │ Alice                           │   │
│  │ Bob                             │   │
│  │ Charlie                         │   │
│  └─────────────────────────────────┘   │
│                                         │
│  勝者 3人でゲーム終了                   │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │       ゲーム開始                 │   │
│  └─────────────────────────────────┘   │
│                                         │
└─────────────────────────────────────────┘
```

#### プレイ中
```
┌─────────────────────────────────────────┐
│  BINGO              Room: 1234          │
├─────────────────────────────────────────┤
│                                         │
│  現在の番号                             │
│  ┌─────────────────────────────────┐   │
│  │           ╔═══════╗             │   │
│  │           ║  42   ║             │   │
│  │           ╚═══════╝             │   │
│  └─────────────────────────────────┘   │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │       次の番号を抽選             │   │
│  └─────────────────────────────────┘   │
│                                         │
│  抽選済み (15/75)                       │
│  B: 3 7 12                              │
│  I: 17 22                               │
│  N: 31 35 42                            │
│  G: 46 52                               │
│  O: 61 68 72                            │
│                                         │
│  勝者 (1/3)                             │
│  1位 Charlie                            │
│                                         │
│  参加者: Alice, Bob, Charlie...         │
└─────────────────────────────────────────┘
```

#### ゲーム終了
```
┌─────────────────────────────────────────┐
│  ゲーム終了！                           │
├─────────────────────────────────────────┤
│                                         │
│  勝者                                   │
│  ┌─────────────────────────────────┐   │
│  │ 1位 Charlie                     │   │
│  │ 2位 Alice                       │   │
│  │ 3位 Bob                         │   │
│  └─────────────────────────────────┘   │
│                                         │
│  次のゲームを開始しますか？             │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │  同じカードで再プレイ            │   │
│  └─────────────────────────────────┘   │
│  ┌─────────────────────────────────┐   │
│  │  新しいカードで再プレイ          │   │
│  └─────────────────────────────────┘   │
│  ┌─────────────────────────────────┐   │
│  │  ルームを終了                   │   │
│  └─────────────────────────────────┘   │
│                                         │
└─────────────────────────────────────────┘
```

### 参加者画面 (`/room/:roomId`)

#### ニックネーム入力（初回のみ）
```
┌─────────────────────────────────────────┐
│         BINGO PARTY!                    │
│            Room: 1234                   │
├─────────────────────────────────────────┤
│                                         │
│  ニックネームを入力してください          │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │ [__________________________]    │   │
│  └─────────────────────────────────┘   │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │       参加する                  │   │
│  └─────────────────────────────────┘   │
│                                         │
└─────────────────────────────────────────┘
```

#### 待機中（ホスト不在）
```
┌─────────────────────────────────────────┐
│  BINGO              Room: 1234          │
├─────────────────────────────────────────┤
│                                         │
│  ホストが不在です                       │
│  ホストの接続を待っています...          │
│                                         │
│  ようこそ Alice さん！                  │
│                                         │
│  あなたのカード:                        │
│       B   I   N   G   O                │
│     ┌───┬───┬───┬───┬───┐             │
│     │ 3 │17 │31 │46 │61 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │ 7 │22 │35 │52 │68 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │12 │28 │ * │58 │72 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │ 5 │19 │42 │55 │75 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │14 │25 │38 │60 │70 │             │
│     └───┴───┴───┴───┴───┘             │
│                                         │
└─────────────────────────────────────────┘
```

#### プレイ中
```
┌─────────────────────────────────────────┐
│  BINGO         42         Room: 1234   │
├─────────────────────────────────────────┤
│                                         │
│       B   I   N   G   O                │
│     ┌───┬───┬───┬───┬───┐             │
│     │ 3 │17 │31*│46 │61 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │ 7*│22 │35 │52 │68 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │12 │28 │ * │58 │72 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │ 5 │19 │42*│55 │75 │             │
│     ├───┼───┼───┼───┼───┤             │
│     │14 │25 │38 │60 │70 │             │
│     └───┴───┴───┴───┴───┘             │
│     (* = マーク済み)                   │
│                                         │
│  抽選済み: 7, 31, 42 ...                │
│                                         │
│  勝者 (1/3): Charlie                   │
│                                         │
│  参加者 (5人)                           │
└─────────────────────────────────────────┘
```

### 観戦画面 (`/room/:roomId/display`)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                        BINGO PARTY!                                         │
│                           Room: 1234                                        │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌───────────────────────────────┐     ┌─────────────────────────────────┐│
│   │                               │     │                                 ││
│   │      現在の番号               │     │  参加者 (5人)                   ││
│   │                               │     │                                 ││
│   │         ╔═════════╗           │     │   Alice                         ││
│   │         ║   42    ║           │     │   Bob                           ││
│   │         ╚═════════╝           │     │   Charlie (BINGO!)              ││
│   │                               │     │   David                         ││
│   │                               │     │   Eve                           ││
│   │                               │     │                                 ││
│   └───────────────────────────────┘     └─────────────────────────────────┘│
│                                                                             │
│   ┌─────────────────────────────────────────────────────────────────────┐  │
│   │  抽選済み番号 (15/75)                                                │  │
│   │                                                                     │  │
│   │  B:   3    7   12   14                                             │  │
│   │  I:  17   22   28                                                  │  │
│   │  N:  31   35   42                                                  │  │
│   │  G:  46   52                                                       │  │
│   │  O:  61   68   72                                                  │  │
│   └─────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│   勝者 (1/3)                                                               │
│   ┌─────────────────────────────────────────────────────────────────────┐  │
│   │  1位 Charlie                                                        │  │
│   └─────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 実装順序

1. **サーバーサイド基盤**
   - 型定義
   - ビンゴロジック
   - ルーム管理
   - WebSocketハンドラー
   - Bunサーバー更新

2. **フロントエンド基盤**
   - フック実装
   - ルーティング

3. **UIコンポーネント**
   - BingoCard, BingoCell
   - NumberSlot
   - DrawnNumbers
   - PlayerList
   - WinnerBanner
   - Confetti
   - GameEndDialog
   - PartyBackground

4. **ページ実装**
   - HomePage
   - PlayerPage
   - HostPage
   - DisplayPage

5. **スタイリング・アニメーション**

6. **テスト・調整**
