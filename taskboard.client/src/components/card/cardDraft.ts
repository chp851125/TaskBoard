import type { BoardDetailDto, CardDto, CardPriority, UpdateCardRequest } from '../../types';
import { CARD_DESCRIPTION_MAX, CARD_TITLE_MAX, PRIORITY_LABELS } from '../boardConstants';
import { formatDate } from '../formatDate';
import { memberName } from '../memberName';

/** 卡片表單的內容（新增與編輯共用）。 */
export interface CardDraft {
  title: string;
  description: string;
  priority: CardPriority;
  /** yyyy-MM-dd；空字串代表沒有開始日期。 */
  startDate: string;
  /** yyyy-MM-dd；空字串代表沒有到期日。 */
  dueDate: string;
  assigneeId: number | null;
  collaboratorIds: number[];
  predecessorIds: number[];
  milestoneId: number | null;
  labelIds: number[];
}

export type DateField = 'startDate' | 'dueDate';

/** 只輸入了一部分的日期欄位。 */
export type IncompleteDates = Partial<Record<DateField, boolean>>;

export type CardField = keyof CardDraft;

export type CardFieldErrors = Partial<Record<CardField, string>>;

export const CARD_FIELD_LABELS: Record<CardField, string> = {
  title: '標題',
  description: '描述',
  priority: '優先級',
  startDate: '開始日期',
  dueDate: '到期日',
  assigneeId: '主要負責人',
  collaboratorIds: '協作者',
  predecessorIds: '前置任務',
  milestoneId: '里程碑',
  labelIds: '標籤',
};

const CARD_FIELDS = Object.keys(CARD_FIELD_LABELS) as CardField[];

export const EMPTY_DRAFT: CardDraft = {
  title: '',
  description: '',
  priority: 'medium',
  startDate: '',
  dueDate: '',
  assigneeId: null,
  collaboratorIds: [],
  predecessorIds: [],
  milestoneId: null,
  labelIds: [],
};

export function toDraft(card: CardDto): CardDraft {
  return {
    title: card.title,
    description: card.description,
    priority: card.priority,
    startDate: card.startDate ?? '',
    dueDate: card.dueDate ?? '',
    assigneeId: card.assigneeId,
    collaboratorIds: card.collaboratorIds,
    predecessorIds: card.predecessorIds,
    milestoneId: card.milestoneId,
    labelIds: card.labelIds,
  };
}

export function toRequestFields(draft: CardDraft) {
  return { ...draft, startDate: draft.startDate || null, dueDate: draft.dueDate || null };
}

export function toUpdateRequest(draft: CardDraft, version: number): UpdateCardRequest {
  return { ...toRequestFields(draft), version };
}

function sameValue(a: CardDraft, b: CardDraft, field: CardField): boolean {
  const left = a[field];
  const right = b[field];
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((id) => right.includes(id));
  }
  return left === right;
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
export function validateDraft(draft: CardDraft, incomplete: IncompleteDates): CardFieldErrors {
  const errors: CardFieldErrors = {};
  const title = draft.title.trim();
  if (!title) errors.title = '請輸入卡片標題。';
  else if (title.length > CARD_TITLE_MAX) errors.title = `卡片標題最多 ${CARD_TITLE_MAX} 字。`;
  if (draft.description.trim().length > CARD_DESCRIPTION_MAX) {
    errors.description = `卡片描述最多 ${CARD_DESCRIPTION_MAX} 字。`;
  }
  if (incomplete.startDate) errors.startDate = '開始日期不完整或不正確。';
  if (incomplete.dueDate) errors.dueDate = '到期日不完整或不正確。';
  else if (draft.startDate && draft.dueDate && draft.startDate > draft.dueDate) {
    errors.startDate = '開始日期不可晚於到期日。';
  }
  if (draft.assigneeId === null && draft.collaboratorIds.length > 0) {
    errors.assigneeId = '指派協作者前，請先指定主要負責人。';
  }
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
export function describeValue(
  draft: CardDraft,
  field: CardField,
  board: BoardDetailDto,
  cardTitle: (cardId: number) => string,
): string {
  const person = (id: number) => memberName(board, id) ?? '（非看板成員）';
  switch (field) {
    case 'title':
      return draft.title;
    case 'description':
      return draft.description || '（空白）';
    case 'priority':
      return PRIORITY_LABELS[draft.priority];
    case 'startDate':
    case 'dueDate':
      return draft[field] ? formatDate(draft[field]) : '無';
    case 'assigneeId':
      return draft.assigneeId === null ? '未指派' : person(draft.assigneeId);
    case 'collaboratorIds':
      return draft.collaboratorIds.map(person).join('、') || '無';
    case 'predecessorIds':
      return draft.predecessorIds.map(cardTitle).join('、') || '無';
    case 'milestoneId':
      return board.milestones.find((m) => m.id === draft.milestoneId)?.name ?? '無';
    case 'labelIds':
      return (
        board.labels
          .filter((label) => draft.labelIds.includes(label.id))
          .map((label) => label.name)
          .join('、') || '無'
      );
  }
}
