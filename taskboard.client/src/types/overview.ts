import type { ActivityLogDto } from './activity';
import type { BoardRole, CardPriority } from './enums';

export interface OverviewCardDto {
  id: number;
  boardId: number;
  boardName: string;
  columnName: string;
  title: string;
  priority: CardPriority;
  /** yyyy-MM-dd */
  dueDate: string | null;
  assigneeId: number | null;
  assigneeName: string | null;
  collaboratorIds: number[];
  collaboratorNames: string[];
  isDone: boolean;
  isOverdue: boolean;
}

export interface BoardProgressDto {
  boardId: number;
  name: string;
  myRole: BoardRole;
  totalCount: number;
  doneCount: number;
  overdueCount: number;
}

export interface PriorityCountDto {
  priority: CardPriority;
  count: number;
}

export interface DashboardActivityDto {
  boardName: string;
  activity: ActivityLogDto;
}

export interface DashboardDto {
  openCount: number;
  overdueCount: number;
  dueSoonCount: number;
  completedRecentCount: number;
  boards: BoardProgressDto[];
  openByPriority: PriorityCountDto[];
  myCards: OverviewCardDto[];
  attentionCards: OverviewCardDto[];
  recentActivities: DashboardActivityDto[];
}
