/** 行事曆的日期計算。日期不含時間，一律以 UTC 運算（與後端的「今天」一致）。 */

const DAY_MS = 86_400_000;

export const toIsoDate = (date: Date) => date.toISOString().slice(0, 10);

export interface Month {
  year: number;
  /** 1~12 */
  month: number;
}

export function currentMonth(): Month {
  const now = new Date();
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
}

/** yyyy-MM；格式不正確時回傳 null。 */
export function parseMonth(value: string | null): Month | null {
  const match = value?.match(/^([12]\d{3})-(0[1-9]|1[0-2])$/);
  return match ? { year: Number(match[1]), month: Number(match[2]) } : null;
}

export const formatMonth = ({ year, month }: Month) => `${year}-${String(month).padStart(2, '0')}`;

export function addMonths({ year, month }: Month, offset: number): Month {
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

/** 月曆格子涵蓋的所有日期（週日起，補滿整週）。 */
export function monthGrid({ year, month }: Month): string[] {
  const first = Date.UTC(year, month - 1, 1);
  const leading = new Date(first).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Math.ceil((leading + days) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => toIsoDate(new Date(first + (i - leading) * DAY_MS)));
}
