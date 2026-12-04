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
  startDate: string | null;
  /** yyyy-MM-dd */
  dueDate: string | null;
  /** 主要負責人。 */
  assigneeId: number | null;
  collaboratorIds: number[];
  predecessorIds: number[];
  milestoneId: number | null;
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
  startDate?: string | null;
  dueDate?: string | null;
  assigneeId?: number | null;
  collaboratorIds?: number[];
  predecessorIds?: number[];
  milestoneId?: number | null;
  labelIds?: number[];
}

/** 整筆取代：日期、assigneeId、milestoneId 為 null 代表清除。 */
export interface UpdateCardRequest {
  version: number;
  title: string;
  description: string | null;
  priority: CardPriority;
  startDate: string | null;
  dueDate: string | null;
  assigneeId: number | null;
  collaboratorIds: number[];
  predecessorIds: number[];
  milestoneId: number | null;
  labelIds: number[];
}

export interface MoveCardRequest {
  version: number;
  targetColumnId: number;
  targetIndex: number;
}
