import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useBoardCards } from '../../hooks/useBoardCards';
import type { BoardDetailDto, CardPriority } from '../../types';
import {
  CARD_DESCRIPTION_MAX,
  CARD_PRIORITIES,
  CARD_TITLE_MAX,
  PRIORITY_LABELS,
} from '../boardConstants';
import { ErrorAlert } from '../ErrorAlert';
import { LabelChip } from '../LabelChip';
import { memberName } from '../memberName';
import { MultiSelectField } from '../MultiSelectField';
import type { CardDraft, CardFieldErrors, DateField } from './cardDraft';

interface Props {
  board: BoardDetailDto;
  /** 編輯中的卡片；新增時省略。 */
  cardId?: number;
  draft: CardDraft;
  errors: CardFieldErrors;
  disabled?: boolean;
  autoFocus?: boolean;
  onChange: (changes: Partial<CardDraft>) => void;
  /** 日期欄位只輸入了一部分時，瀏覽器的值是空字串，需另外回報以免誤清除日期。 */
  onDateIncomplete: (field: DateField, incomplete: boolean) => void;
}

/** 卡片內容欄位（新增與編輯共用）。負責人僅限看板成員、標籤等僅限此看板（B4、B12）。 */
export function CardFields({
  board,
  cardId,
  draft,
  errors,
  disabled,
  autoFocus,
  onChange,
  onDateIncomplete,
}: Props) {
  const { cards, cardTitle, error: cardsError } = useBoardCards(board.id);
  const isMember = board.members.some((m) => m.userId === draft.assigneeId);
  // 已被刪除的標籤、里程碑不列入選取值。
  const labelIds = draft.labelIds.filter((id) => board.labels.some((label) => label.id === id));
  const milestoneId = board.milestones.some((m) => m.id === draft.milestoneId)
    ? String(draft.milestoneId)
    : '';

  const collaboratorOptions = [
    ...board.members
      .filter((m) => m.userId !== draft.assigneeId)
      .map((m) => ({ id: m.userId, label: m.displayName })),
    ...draft.collaboratorIds
      .filter((id) => memberName(board, id) === null)
      .map((id) => ({ id, label: '（非看板成員）' })),
  ];
  const predecessorOptions = [
    ...cards.filter((c) => c.id !== cardId).map((c) => ({ id: c.id, label: c.title })),
    // 已封存的前置任務仍要看得到、可移除。
    ...draft.predecessorIds
      .filter((id) => !cards.some((c) => c.id === id))
      .map((id) => ({ id, label: cardTitle(id) })),
  ];

  /** 把某位協作者改為主要負責人時，原本的主要負責人換到協作者。 */
  function changePrimary(assigneeId: number | null) {
    const promoted = assigneeId !== null && draft.collaboratorIds.includes(assigneeId);
    const collaboratorIds = draft.collaboratorIds.filter((id) => id !== assigneeId);
    if (promoted && draft.assigneeId !== null) collaboratorIds.push(draft.assigneeId);
    onChange({ assigneeId, collaboratorIds });
  }

  const dateField = (field: DateField, label: string) => (
    <TextField
      type="date"
      label={label}
      disabled={disabled}
      value={draft[field]}
      error={Boolean(errors[field])}
      helperText={errors[field]}
      onChange={(e) => {
        onDateIncomplete(field, (e.target as HTMLInputElement).validity.badInput);
        onChange({ [field]: e.target.value });
      }}
      onBlur={(e) => onDateIncomplete(field, (e.target as HTMLInputElement).validity.badInput)}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: '9999-12-31' } }}
      sx={{ flex: '1 1 160px' }}
    />
  );

  return (
    <>
      <TextField
        label="標題"
        required
        autoFocus={autoFocus}
        disabled={disabled}
        value={draft.title}
        error={Boolean(errors.title)}
        helperText={errors.title}
        onChange={(e) => onChange({ title: e.target.value })}
        slotProps={{ htmlInput: { maxLength: CARD_TITLE_MAX } }}
      />
      <TextField
        label="描述"
        multiline
        minRows={4}
        disabled={disabled}
        value={draft.description}
        error={Boolean(errors.description)}
        helperText={errors.description ?? `${draft.description.length} / ${CARD_DESCRIPTION_MAX}`}
        onChange={(e) => onChange({ description: e.target.value })}
        slotProps={{ htmlInput: { maxLength: CARD_DESCRIPTION_MAX } }}
      />
      <TextField
        select
        label="優先級"
        disabled={disabled}
        value={draft.priority}
        error={Boolean(errors.priority)}
        helperText={errors.priority}
        onChange={(e) => onChange({ priority: e.target.value as CardPriority })}
      >
        {CARD_PRIORITIES.map((priority) => (
          <MenuItem key={priority} value={priority}>
            {PRIORITY_LABELS[priority]}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="主要負責人"
        disabled={disabled}
        value={draft.assigneeId === null ? '' : String(draft.assigneeId)}
        error={Boolean(errors.assigneeId)}
        helperText={errors.assigneeId}
        onChange={(e) => changePrimary(e.target.value ? Number(e.target.value) : null)}
        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      >
        <MenuItem value="">未指派</MenuItem>
        {draft.assigneeId !== null && !isMember && (
          <MenuItem value={String(draft.assigneeId)}>（非看板成員）</MenuItem>
        )}
        {board.members.map((member) => (
          <MenuItem key={member.userId} value={String(member.userId)}>
            {member.displayName}
          </MenuItem>
        ))}
      </TextField>
      <MultiSelectField
        label="協作者"
        options={collaboratorOptions}
        value={draft.collaboratorIds}
        disabled={disabled || (draft.assigneeId === null && draft.collaboratorIds.length === 0)}
        error={errors.collaboratorIds}
        helperText={draft.assigneeId === null ? '請先指定主要負責人。' : '可指派多人。'}
        onChange={(collaboratorIds) => onChange({ collaboratorIds })}
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {dateField('startDate', '開始日期')}
        {dateField('dueDate', '到期日')}
      </div>
      <ErrorAlert message={cardsError} />
      <MultiSelectField
        label="前置任務"
        options={predecessorOptions}
        value={draft.predecessorIds}
        disabled={disabled}
        error={errors.predecessorIds}
        helperText="這些任務完成後，本卡片才能順利進行。"
        onChange={(predecessorIds) => onChange({ predecessorIds })}
      />
      <TextField
        select
        label="里程碑"
        disabled={disabled || board.milestones.length === 0}
        value={milestoneId}
        error={Boolean(errors.milestoneId)}
        helperText={
          errors.milestoneId ??
          (board.milestones.length === 0 ? '此看板還沒有里程碑。' : undefined)
        }
        onChange={(e) => onChange({ milestoneId: e.target.value ? Number(e.target.value) : null })}
        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      >
        <MenuItem value="">無</MenuItem>
        {board.milestones.map((milestone) => (
          <MenuItem key={milestone.id} value={String(milestone.id)}>
            {milestone.name}
          </MenuItem>
        ))}
      </TextField>
      <MultiSelectField
        label="標籤"
        options={board.labels.map((label) => ({ id: label.id, label: label.name }))}
        value={labelIds}
        disabled={disabled || board.labels.length === 0}
        error={errors.labelIds}
        helperText={board.labels.length === 0 ? '此看板還沒有標籤。' : '按標籤上的「×」即可移除。'}
        renderChip={(option, props) => (
          <LabelChip
            {...props}
            label={board.labels.find((label) => label.id === option.id)!}
          />
        )}
        onChange={(next) => onChange({ labelIds: next })}
      />
    </>
  );
}
