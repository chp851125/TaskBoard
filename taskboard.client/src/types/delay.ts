import type { CardPriority, DelayKind, MilestoneStatus } from './enums';

export interface CardRefDto {
  id: number;
  boardId: number;
  title: string;
  assigneeName: string | null;
  lateDays: number;
}

export interface DelayItemDto {
  id: number;
  boardId: number;
  boardName: string;
  columnName: string;
  title: string;
  priority: CardPriority;
  startDate: string | null;
  dueDate: string | null;
  assigneeId: number | null;
  assigneeName: string | null;
  kind: DelayKind;
  lateDays: number;
  /** 造成問題的前置任務（含間接）。 */
  causes: CardRefDto[];
  /** 排在此卡片之後、尚未完成的任務數。 */
  affectedCount: number;
}

export interface PersonLoadDto {
  assigneeId: number | null;
  assigneeName: string | null;
  openCount: number;
  overdueCount: number;
  rootDelayCount: number;
  cascadeDelayCount: number;
  atRiskCount: number;
  totalLateDays: number;
  lateDoneCount: number;
}

export interface MilestoneProgressDto {
  id: number;
  boardId: number;
  boardName: string;
  name: string;
  dueDate: string;
  totalCount: number;
  doneCount: number;
  problemCount: number;
  status: MilestoneStatus;
}

export interface DelayReportDto {
  openCount: number;
  overdueCount: number;
  rootDelayCount: number;
  cascadeDelayCount: number;
  atRiskCount: number;
  lateDoneCount: number;
  items: DelayItemDto[];
  people: PersonLoadDto[];
  milestones: MilestoneProgressDto[];
}
