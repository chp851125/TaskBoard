import type { ActivityType } from './enums';

export interface ActivityLogDto {
  id: number;
  boardId: number;
  cardId: number | null;
  actorId: number;
  actorName: string;
  type: ActivityType;
  description: string;
  createdAt: string;
}
