// 後端列舉以 camelCase 字串傳輸（Models/Enums.cs）。

export type GlobalRole = 'admin' | 'member';

export type BoardRole = 'owner' | 'editor' | 'viewer';

export type CardPriority = 'low' | 'medium' | 'high' | 'urgent';

export type ActivityType =
  | 'cardCreated'
  | 'cardMoved'
  | 'assigneeChanged'
  | 'dueDateChanged'
  | 'cardArchived'
  | 'cardRestored'
  | 'commentAdded'
  | 'cardUpdated';

export type DelayKind = 'rootDelay' | 'cascadeDelay' | 'atRisk' | 'scheduleConflict';

export type MilestoneStatus = 'empty' | 'onTrack' | 'atRisk' | 'missed' | 'achieved';
