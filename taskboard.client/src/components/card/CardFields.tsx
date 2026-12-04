import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import type { BoardDetailDto, CardPriority } from '../../types';
import {
  CARD_DESCRIPTION_MAX,
  CARD_PRIORITIES,
  CARD_TITLE_MAX,
  PRIORITY_LABELS,
} from '../boardConstants';
import { LabelChip } from '../LabelChip';
import type { CardDraft, CardFieldErrors } from './cardDraft';

interface Props {
  board: BoardDetailDto;
  draft: CardDraft;
  errors: CardFieldErrors;
  disabled?: boolean;
  autoFocus?: boolean;
  onChange: (changes: Partial<CardDraft>) => void;
  /** 日期欄位只輸入了一部分時，瀏覽器的值是空字串，需另外回報以免誤清除到期日。 */
  onDueDateIncomplete: (incomplete: boolean) => void;
}

/** 卡片內容欄位（新增與編輯共用）。指派人僅限看板成員、標籤僅限此看板（B4）。 */
export function CardFields({
  board,
  draft,
  errors,
  disabled,
  autoFocus,
  onChange,
  onDueDateIncomplete,
}: Props) {
  const isMember = board.members.some((m) => m.userId === draft.assigneeId);
  // 已被刪除的標籤不列入選取值。
  const labelIds = draft.labelIds.filter((id) => board.labels.some((label) => label.id === id));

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
        type="date"
        label="到期日"
        disabled={disabled}
        value={draft.dueDate}
        error={Boolean(errors.dueDate)}
        helperText={errors.dueDate}
        onChange={(e) => {
          onDueDateIncomplete((e.target as HTMLInputElement).validity.badInput);
          onChange({ dueDate: e.target.value });
        }}
        onBlur={(e) => onDueDateIncomplete((e.target as HTMLInputElement).validity.badInput)}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: '9999-12-31' } }}
      />
      <TextField
        select
        label="指派人"
        disabled={disabled}
        value={draft.assigneeId === null ? '' : String(draft.assigneeId)}
        error={Boolean(errors.assigneeId)}
        helperText={errors.assigneeId}
        onChange={(e) => onChange({ assigneeId: e.target.value ? Number(e.target.value) : null })}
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
      <TextField
        select
        label="標籤"
        disabled={disabled || board.labels.length === 0}
        value={labelIds}
        error={Boolean(errors.labelIds)}
        helperText={errors.labelIds ?? (board.labels.length === 0 ? '此看板還沒有標籤。' : undefined)}
        onChange={(e) => onChange({ labelIds: e.target.value as unknown as number[] })}
        slotProps={{
          select: {
            multiple: true,
            renderValue: (selected) => (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {board.labels
                  .filter((label) => (selected as number[]).includes(label.id))
                  .map((label) => (
                    <LabelChip key={label.id} label={label} />
                  ))}
              </Box>
            ),
          },
        }}
      >
        {board.labels.map((label) => (
          <MenuItem key={label.id} value={label.id}>
            <LabelChip label={label} />
          </MenuItem>
        ))}
      </TextField>
    </>
  );
}
