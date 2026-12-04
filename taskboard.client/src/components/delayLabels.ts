import type { DelayKind, MilestoneStatus } from '../types';

type Tone = 'default' | 'success' | 'warning' | 'error' | 'info';

export const DELAY_KIND_LABELS: Record<DelayKind, string> = {
  rootDelay: '延遲源頭',
  cascadeDelay: '被前置拖累',
  atRisk: '有延遲風險',
  scheduleConflict: '排程衝突',
};

export const DELAY_KIND_COLORS: Record<DelayKind, Tone> = {
  rootDelay: 'error',
  cascadeDelay: 'error',
  atRisk: 'warning',
  scheduleConflict: 'info',
};

export const MILESTONE_STATUS_LABELS: Record<MilestoneStatus, string> = {
  empty: '尚無卡片',
  onTrack: '進度正常',
  atRisk: '有風險',
  missed: '已逾期',
  achieved: '已達成',
};

export const MILESTONE_STATUS_COLORS: Record<MilestoneStatus, Tone> = {
  empty: 'default',
  onTrack: 'info',
  atRisk: 'warning',
  missed: 'error',
  achieved: 'success',
};
