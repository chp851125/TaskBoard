/** 甘特圖的日期與座標計算。日期為 yyyy-MM-dd，一律以 UTC 運算。 */

const DAY_MS = 86_400_000;
/** 圖表最多顯示的天數；超出的部分裁切。 */
const MAX_DAYS = 370;

export const DAY_WIDTH = 28;
export const ROW_HEIGHT = 48;

export const dayNumber = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);

export const dateOfDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

export interface Range {
  first: number;
  days: number;
}

/** 涵蓋所有日期並在前後留白。dates 至少要有一個（通常含今天）。 */
export function dateRange(dates: string[], today: string): Range {
  const numbers = dates.map(dayNumber);
  let first = Math.min(...numbers) - 2;
  const last = Math.max(...numbers) + 3;
  // 太長時保留今天附近的區間。
  if (last - first + 1 > MAX_DAYS) first = Math.max(first, dayNumber(today) - 90);
  return { first, days: Math.min(Math.max(last - first + 1, 14), MAX_DAYS) };
}
