import type { CardPriority } from './enums';

export interface CardDto {
  id: number;
  boardId: number;
  columnId: number;
  order: number;
  title: string;
  description: string;
  priority: CardPriority;
  /** yyyy-MM-dd */
  dueDate: string | null;
  assigneeId: number | null;
  labelIds: number[];
  isArchived: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
  isOverdue: boolean;
}

export interface CardFilter {
  assigneeId?: number;
  labelId?: number;
  priority?: CardPriority;
  isOverdue?: boolean;
  keyword?: string;
}

export interface CreateCardRequest {
  columnId: number;
  title: string;
  description?: string | null;
  priority?: CardPriority;
  dueDate?: string | null;
  assigneeId?: number | null;
  labelIds?: number[];
}

/** 整筆取代：dueDate / assigneeId 為 null 代表清除。 */
export interface UpdateCardRequest {
  version: number;
  title: string;
  description: string | null;
  priority: CardPriority;
  dueDate: string | null;
  assigneeId: number | null;
  labelIds: number[];
}

export interface MoveCardRequest {
  version: number;
  targetColumnId: number;
  targetIndex: number;
}
