import type { BoardRole, CommentDto } from '../types';

// 只用來決定畫面顯示；真正的權限以後端為準（B1、B2）。

/** 看板設定、成員、欄位、標籤、刪除看板。Admin 的 myRole 一律為 owner。 */
export function canManageBoard(role: BoardRole): boolean {
  return role === 'owner';
}

/** 新增、編輯、封存、還原卡片與留言（B2、B7）。 */
export function canEditCards(role: BoardRole): boolean {
  return role !== 'viewer';
}

/** 限留言者本人或 Owner / Admin；Viewer 一律不可（B8）。已封存卡片另由呼叫端排除。 */
export function canDeleteComment(role: BoardRole, comment: CommentDto, userId: number): boolean {
  return canEditCards(role) && (role === 'owner' || comment.authorId === userId);
}
