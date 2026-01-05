/**
 * ビンゴカード生成・判定ロジック
 * 
 * 標準ビンゴルール:
 * - B: 1-15
 * - I: 16-30
 * - N: 31-45 (中央はFREE)
 * - G: 46-60
 * - O: 61-75
 */

/** 各列の番号範囲 */
export const COLUMN_RANGES = {
  B: { min: 1, max: 15 },
  I: { min: 16, max: 30 },
  N: { min: 31, max: 45 },
  G: { min: 46, max: 60 },
  O: { min: 61, max: 75 },
} as const;

/** 列のラベル */
export const COLUMN_LABELS = ['B', 'I', 'N', 'G', 'O'] as const;

/** カードサイズ */
export const CARD_SIZE = 5;

/** 中央のFREEセルの位置 */
export const FREE_CELL = { row: 2, col: 2 };

/** 全番号の範囲（COLUMN_RANGESから自動計算） */
export const MIN_NUMBER = Math.min(...Object.values(COLUMN_RANGES).map(r => r.min));
export const MAX_NUMBER = Math.max(...Object.values(COLUMN_RANGES).map(r => r.max));

/** 全番号の個数 */
export const TOTAL_NUMBERS = MAX_NUMBER - MIN_NUMBER + 1;

/**
 * 暗号学的に安全な乱数を取得する (0 <= n < max)
 * モジュロバイアスを回避するため、リジェクションサンプリングを使用
 */
function getSecureRandomInt(max: number): number {
  const array = new Uint32Array(1);
  const maxUint32 = 0xFFFFFFFF;
  const limit = maxUint32 - (maxUint32 % max);
  
  let value: number;
  do {
    crypto.getRandomValues(array);
    value = array[0]!;
  } while (value >= limit);
  
  return value % max;
}

/**
 * 指定範囲からランダムに n 個の数字を選ぶ
 */
function getRandomNumbers(min: number, max: number, count: number): number[] {
  const numbers: number[] = [];
  for (let i = min; i <= max; i++) {
    numbers.push(i);
  }
  
  // Fisher-Yates shuffle with secure random
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    const temp = numbers[i]!;
    numbers[i] = numbers[j]!;
    numbers[j] = temp;
  }
  
  return numbers.slice(0, count);
}

/**
 * ビンゴカードを生成する
 * @returns 5x5の数字配列（中央は0でFREEを表す）
 */
export function generateCard(): number[][] {
  const card: number[][] = [];
  const ranges = [
    COLUMN_RANGES.B,
    COLUMN_RANGES.I,
    COLUMN_RANGES.N,
    COLUMN_RANGES.G,
    COLUMN_RANGES.O,
  ];
  
  // 各列のランダムな数字を取得
  const columns = ranges.map(range => 
    getRandomNumbers(range.min, range.max, CARD_SIZE)
  );
  
  // 行と列を入れ替えて2次元配列を作成
  for (let row = 0; row < CARD_SIZE; row++) {
    card[row] = [];
    for (let col = 0; col < CARD_SIZE; col++) {
      card[row]![col] = columns[col]![row]!;
    }
  }
  
  // 中央をFREE (0) に設定
  card[FREE_CELL.row]![FREE_CELL.col] = 0;
  
  return card;
}

/**
 * 抽選された番号に基づいてマーク状態を計算する
 * @param card ビンゴカード
 * @param drawnNumbers 抽選済み番号
 * @returns マーク状態の5x5配列
 */
export function getMarkedCells(card: number[][], drawnNumbers: number[]): boolean[][] {
  const drawnSet = new Set(drawnNumbers);
  const marked: boolean[][] = [];
  
  for (let row = 0; row < CARD_SIZE; row++) {
    marked[row] = [];
    for (let col = 0; col < CARD_SIZE; col++) {
      const num = card[row]![col]!;
      // FREE (0) または抽選済みの番号ならマーク
      marked[row]![col] = num === 0 || drawnSet.has(num);
    }
  }
  
  return marked;
}

/**
 * ビンゴ達成かどうかをチェックする
 * @param card ビンゴカード
 * @param drawnNumbers 抽選済み番号
 * @returns ビンゴ達成ならtrue
 */
export function checkBingo(card: number[][], drawnNumbers: number[]): boolean {
  const marked = getMarkedCells(card, drawnNumbers);
  
  // 横のチェック
  for (let row = 0; row < CARD_SIZE; row++) {
    if (marked[row]!.every(cell => cell)) {
      return true;
    }
  }
  
  // 縦のチェック
  for (let col = 0; col < CARD_SIZE; col++) {
    let allMarked = true;
    for (let row = 0; row < CARD_SIZE; row++) {
      if (!marked[row]![col]) {
        allMarked = false;
        break;
      }
    }
    if (allMarked) {
      return true;
    }
  }
  
  // 斜め（左上から右下）のチェック
  let diag1 = true;
  for (let i = 0; i < CARD_SIZE; i++) {
    if (!marked[i]![i]) {
      diag1 = false;
      break;
    }
  }
  if (diag1) {
    return true;
  }
  
  // 斜め（右上から左下）のチェック
  let diag2 = true;
  for (let i = 0; i < CARD_SIZE; i++) {
    if (!marked[i]![CARD_SIZE - 1 - i]) {
      diag2 = false;
      break;
    }
  }
  if (diag2) {
    return true;
  }
  
  return false;
}

/**
 * 番号がどの列に属するかを取得する
 * @param num 番号
 * @returns 列のラベル (B, I, N, G, O)
 */
export function getColumnLabel(num: number): typeof COLUMN_LABELS[number] {
  if (num >= COLUMN_RANGES.B.min && num <= COLUMN_RANGES.B.max) return 'B';
  if (num >= COLUMN_RANGES.I.min && num <= COLUMN_RANGES.I.max) return 'I';
  if (num >= COLUMN_RANGES.N.min && num <= COLUMN_RANGES.N.max) return 'N';
  if (num >= COLUMN_RANGES.G.min && num <= COLUMN_RANGES.G.max) return 'G';
  return 'O';
}

/**
 * 抽選済み番号を列ごとにグループ化する
 * @param drawnNumbers 抽選済み番号
 * @returns 列ごとにソートされた番号
 */
export function groupNumbersByColumn(drawnNumbers: number[]): Record<typeof COLUMN_LABELS[number], number[]> {
  const grouped: Record<typeof COLUMN_LABELS[number], number[]> = {
    B: [],
    I: [],
    N: [],
    G: [],
    O: [],
  };
  
  for (const num of drawnNumbers) {
    const label = getColumnLabel(num);
    grouped[label].push(num);
  }
  
  // 各列をソート
  for (const label of COLUMN_LABELS) {
    grouped[label].sort((a, b) => a - b);
  }
  
  return grouped;
}

/**
 * まだ抽選されていない番号からランダムに1つ選ぶ
 * @param drawnNumbers 抽選済み番号
 * @returns 抽選された番号、または全て抽選済みの場合はnull
 */
export function drawNumber(drawnNumbers: number[]): number | null {
  const drawnSet = new Set(drawnNumbers);
  const remaining: number[] = [];
  
  for (let i = MIN_NUMBER; i <= MAX_NUMBER; i++) {
    if (!drawnSet.has(i)) {
      remaining.push(i);
    }
  }
  
  if (remaining.length === 0) {
    return null;
  }
  
  const index = getSecureRandomInt(remaining.length);
  return remaining[index] ?? null;
}

/**
 * 4桁のルームコードを生成する
 * @returns 4桁の数字文字列
 */
export function generateRoomCode(): string {
  const code = getSecureRandomInt(10000);
  return code.toString().padStart(4, '0');
}
