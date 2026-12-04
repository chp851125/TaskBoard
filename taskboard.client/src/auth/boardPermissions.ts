import type { BoardRole } from '../types';

// 只用來決定畫面顯示；真正的權限以後端為準（B1、B2）。

/** 看板設定、成員、欄位、標籤、刪除看板。Admin 的 myRole 一律為 owner。 */
export function canManageBoard(role: BoardRole): boolean {
  return role === 'owner';
}
