import type { BoardDetailDto, CardDto, CardPriority, UpdateCardRequest } from '../../types';
import { CARD_DESCRIPTION_MAX, CARD_TITLE_MAX, PRIORITY_LABELS } from '../boardConstants';
import { formatDate } from '../formatDate';

/** 卡片表單的內容（新增與編輯共用）。 */
export interface CardDraft {
  title: string;
  description: string;
  priority: CardPriority;
  /** yyyy-MM-dd；空字串代表沒有到期日。 */
  dueDate: string;
  assigneeId: number | null;
  labelIds: number[];
}

export type CardField = keyof CardDraft;

export type CardFieldErrors = Partial<Record<CardField, string>>;

export const CARD_FIELD_LABELS: Record<CardField, string> = {
  title: '標題',
  description: '描述',
  priority: '優先級',
  dueDate: '到期日',
  assigneeId: '指派人',
  labelIds: '標籤',
};

const CARD_FIELDS = Object.keys(CARD_FIELD_LABELS) as CardField[];

export const EMPTY_DRAFT: CardDraft = {
  title: '',
  description: '',
  priority: 'medium',
  dueDate: '',
  assigneeId: null,
  labelIds: [],
};

export function toDraft(card: CardDto): CardDraft {
  return {
    title: card.title,
    description: card.description,
    priority: card.priority,
    dueDate: card.dueDate ?? '',
    assigneeId: card.assigneeId,
    labelIds: card.labelIds,
  };
}

export function toUpdateRequest(draft: CardDraft, version: number): UpdateCardRequest {
  return { ...draft, dueDate: draft.dueDate || null, version };
}

function sameValue(a: CardDraft, b: CardDraft, field: CardField): boolean {
  if (field === 'labelIds') {
    return a.labelIds.length === b.labelIds.length && a.labelIds.every((id) => b.labelIds.includes(id));
  }
  return a[field] === b[field];
}

/** 兩份內容不同的欄位。 */
export function changedFields(from: CardDraft, to: CardDraft): CardField[] {
  return CARD_FIELDS.filter((field) => !sameValue(from, to, field));
}

/** 以最新內容為底，只套上我相對於 base 改過的欄位，避免蓋掉別人改的其他欄位。 */
export function rebaseDraft(base: CardDraft, mine: CardDraft, latest: CardDraft): CardDraft {
  const changes = changedFields(base, mine).map((field) => [field, mine[field]] as const);
  return { ...latest, ...(Object.fromEntries(changes) as Partial<CardDraft>) };
}

/** 前端先擋明顯錯誤（B4）；其餘以後端訊息為準。 */
export function validateDraft(draft: CardDraft, dueDateIncomplete: boolean): CardFieldErrors {
  const errors: CardFieldErrors = {};
  const title = draft.title.trim();
  if (!title) errors.title = '請輸入卡片標題。';
  else if (title.length > CARD_TITLE_MAX) errors.title = `卡片標題最多 ${CARD_TITLE_MAX} 字。`;
  if (draft.description.trim().length > CARD_DESCRIPTION_MAX) {
    errors.description = `卡片描述最多 ${CARD_DESCRIPTION_MAX} 字。`;
  }
  if (dueDateIncomplete) errors.dueDate = '到期日不完整或不正確。';
  return errors;
}

/** 後端模型驗證的欄位錯誤（鍵如 Title、$.dueDate）對應到表單欄位。 */
export function toCardFieldErrors(fieldErrors: Record<string, string[]>): CardFieldErrors {
  const errors: CardFieldErrors = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    const name = key.replace(/^\$\./, '').toLowerCase();
    const field = CARD_FIELDS.find((f) => f.toLowerCase() === name);
    if (field) errors[field] = messages.join(' ');
  }
  return errors;
}

/** 欄位值的顯示文字（衝突比對用）。 */
export function describeValue(draft: CardDraft, field: CardField, board: BoardDetailDto): string {
  switch (field) {
    case 'title':
      return draft.title;
    case 'description':
      return draft.description || '（空白）';
    case 'priority':
      return PRIORITY_LABELS[draft.priority];
    case 'dueDate':
      return draft.dueDate ? formatDate(draft.dueDate) : '無';
    case 'assigneeId':
      if (draft.assigneeId === null) return '未指派';
      return (
        board.members.find((m) => m.userId === draft.assigneeId)?.displayName ?? '（非看板成員）'
      );
    case 'labelIds':
      return (
        board.labels
          .filter((label) => draft.labelIds.includes(label.id))
          .map((label) => label.name)
          .join('、') || '無'
      );
  }
}
