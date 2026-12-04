import type { BoardRole, CardPriority } from '../types';

export const BOARD_ROLE_LABELS: Record<BoardRole, string> = {
  owner: '擁有者',
  editor: '編輯者',
  viewer: '檢視者',
};

export const BOARD_ROLES: BoardRole[] = ['owner', 'editor', 'viewer'];

export const PRIORITY_LABELS: Record<CardPriority, string> = {
  low: '低',
  medium: '中',
  high: '高',
  urgent: '緊急',
};

export const CARD_PRIORITIES: CardPriority[] = ['low', 'medium', 'high', 'urgent'];

export const PRIORITY_COLORS: Record<CardPriority, 'default' | 'info' | 'warning' | 'error'> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  urgent: 'error',
};

/** 卡片左側色條。 */
export const PRIORITY_ACCENTS: Record<CardPriority, string> = {
  low: 'grey.400',
  medium: 'info.main',
  high: 'warning.main',
  urgent: 'error.main',
};

/** 與後端 Service 的長度上限一致。 */
export const BOARD_NAME_MAX = 50;
export const BOARD_DESCRIPTION_MAX = 500;
export const COLUMN_NAME_MAX = 30;
export const LABEL_NAME_MAX = 20;
export const MILESTONE_NAME_MAX = 30;
export const DEFAULT_LABEL_COLOR = '#3e63dd';
export const CARD_TITLE_MAX = 100;
export const CARD_DESCRIPTION_MAX = 2000;
export const COMMENT_MAX = 500;
/** 篩選關鍵字的輸入上限（僅前端）。 */
export const KEYWORD_MAX = 100;
