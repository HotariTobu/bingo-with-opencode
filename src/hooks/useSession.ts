/**
 * LocalStorageでセッション情報を管理するフック
 */

import { useCallback } from 'react';
import type { SessionData } from '../server/types';

const SESSION_KEY_PREFIX = 'bingo_session_';

/**
 * セッション管理フック
 */
export function useSession(roomId: string | null) {
  const storageKey = roomId ? `${SESSION_KEY_PREFIX}${roomId}` : null;

  /**
   * セッションを取得
   */
  const getSession = useCallback((): SessionData | null => {
    if (!storageKey) return null;
    
    try {
      const data = localStorage.getItem(storageKey);
      if (!data) return null;
      return JSON.parse(data) as SessionData;
    } catch {
      return null;
    }
  }, [storageKey]);

  /**
   * セッションを保存
   */
  const saveSession = useCallback((data: SessionData): void => {
    if (!storageKey) return;
    
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save session:', e);
    }
  }, [storageKey]);

  /**
   * セッションを削除
   */
  const clearSession = useCallback((): void => {
    if (!storageKey) return;
    
    try {
      localStorage.removeItem(storageKey);
    } catch (e) {
      console.error('Failed to clear session:', e);
    }
  }, [storageKey]);

  /**
   * セッションを更新（部分更新）
   */
  const updateSession = useCallback((updates: Partial<SessionData>): void => {
    const current = getSession();
    if (current) {
      saveSession({ ...current, ...updates });
    }
  }, [getSession, saveSession]);

  return {
    getSession,
    saveSession,
    clearSession,
    updateSession,
  };
}

/**
 * 全てのビンゴセッションをクリア（デバッグ用）
 */
export function clearAllSessions(): void {
  const keys = Object.keys(localStorage);
  for (const key of keys) {
    if (key.startsWith(SESSION_KEY_PREFIX)) {
      localStorage.removeItem(key);
    }
  }
}
