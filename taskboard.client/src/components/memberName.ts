import type { BoardDetailDto } from '../types';

/** 看板成員的顯示名稱；未指派或非成員回傳 null。 */
export function memberName(board: BoardDetailDto, userId: number | null): string | null {
  return board.members.find((m) => m.userId === userId)?.displayName ?? null;
}
