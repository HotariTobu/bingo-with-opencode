/**
 * Zodスキーマ定義
 */

import { z } from 'zod';

// ルーム作成フォーム
export const createRoomSchema = z.object({
  winnerCount: z.number().min(1, '1以上の値を入力してください').max(100, '100以下の値を入力してください').default(3),
});
export type CreateRoomInput = z.infer<typeof createRoomSchema>;

// ルーム参加フォーム（ホームから）
export const joinRoomSchema = z.object({
  roomId: z.string().length(4, '4桁の数字を入力してください').regex(/^\d{4}$/, 'ルームコードは4桁の数字です'),
});
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;

// ニックネーム入力フォーム
export const nicknameSchema = z.object({
  nickname: z.string().min(1, 'ニックネームを入力してください').max(20, '20文字以内で入力してください'),
});
export type NicknameInput = z.infer<typeof nicknameSchema>;
