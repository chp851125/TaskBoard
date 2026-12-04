import type { BoardRole } from './enums';

export interface BoardSummaryDto {
  id: number;
  name: string;
  description: string;
  createdAt: string;
  /** 目前使用者的有效角色（Admin 一律為 owner）。 */
  myRole: BoardRole;
  memberCount: number;
  cardCount: number;
  doneCount: number;
  overdueCount: number;
  memberNames: string[];
}

export interface ColumnDto {
  id: number;
  boardId: number;
  name: string;
  order: number;
  /** null 表示不限。 */
  wipLimit: number | null;
  isDoneColumn: boolean;
}

export interface BoardMemberDto {
  userId: number;
  username: string;
  displayName: string;
  role: BoardRole;
}

export interface LabelDto {
  id: number;
  boardId: number;
  name: string;
  /** #rrggbb */
  color: string;
}

export interface BoardDetailDto {
  id: number;
  name: string;
  description: string;
  createdAt: string;
  myRole: BoardRole;
  columns: ColumnDto[];
  members: BoardMemberDto[];
  labels: LabelDto[];
  milestones: MilestoneDto[];
}

export interface MilestoneDto {
  id: number;
  boardId: number;
  name: string;
  /** yyyy-MM-dd */
  dueDate: string;
}

export interface MilestoneRequest {
  name: string;
  dueDate: string;
}

export interface NewColumnRequest {
  name: string;
  wipLimit: number | null;
  isDoneColumn: boolean;
}

/** columns 省略代表使用三個預設欄位；members 不含建立者。 */
export interface CreateBoardRequest extends BoardRequest {
  members?: AddMemberRequest[];
  columns?: NewColumnRequest[];
  labels?: LabelRequest[];
  milestones?: MilestoneRequest[];
}

export interface BoardRequest {
  name: string;
  description?: string | null;
}

export interface AddMemberRequest {
  userId: number;
  role: BoardRole;
}

export interface UpdateMemberRoleRequest {
  role: BoardRole;
}

export interface ColumnNameRequest {
  name: string;
}

export interface MoveColumnRequest {
  order: number;
}

export interface SetWipLimitRequest {
  wipLimit: number | null;
}

export interface LabelRequest {
  name: string;
  color: string;
}

/** 可加入看板的使用者（尚非成員）。 */
export interface MemberCandidateDto {
  userId: number;
  username: string;
  displayName: string;
}
