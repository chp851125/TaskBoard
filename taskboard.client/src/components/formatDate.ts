/** yyyy-MM-dd → yyyy/MM/dd。日期不含時間，不做時區換算。 */
export function formatDate(date: string): string {
  return date.replaceAll('-', '/');
}

/** UTC 時間字串 → 使用者當地的日期與時間。 */
export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('zh-TW', { dateStyle: 'medium', timeStyle: 'short' });
}
