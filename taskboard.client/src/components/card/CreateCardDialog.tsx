import { useState } from 'react';
import { cardsApi } from '../../api/cardsApi';
import { useAction } from '../../hooks/useAction';
import type { BoardDetailDto, ColumnDto } from '../../types';
import { FormDialog } from '../FormDialog';
import { CardFields } from './CardFields';
import {
  EMPTY_DRAFT,
  toCardFieldErrors,
  toRequestFields,
  validateDraft,
  type CardFieldErrors,
  type IncompleteDates,
} from './cardDraft';

interface Props {
  board: BoardDetailDto;
  column: ColumnDto;
  onChanged: () => Promise<void>;
  onClose: () => void;
}

/** WIP 已滿等規則由後端判斷（B3），原因直接顯示在對話框內。 */
export function CreateCardDialog({ board, column, onChanged, onClose }: Props) {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [incomplete, setIncomplete] = useState<IncompleteDates>({});
  const [localErrors, setLocalErrors] = useState<CardFieldErrors>({});
  const { busy, error, fieldErrors, run } = useAction();

  async function submit() {
    const errors = validateDraft(draft, incomplete);
    setLocalErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const ok = await run(() =>
      cardsApi.create(board.id, { ...toRequestFields(draft), columnId: column.id }),
    );
    // 失敗也重抓：欄位的卡片數可能已經改變。
    await onChanged();
    if (ok) onClose();
  }

  return (
    <FormDialog
      title={`在「${column.name}」新增卡片`}
      submitLabel="新增"
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <CardFields
        board={board}
        draft={draft}
        errors={{ ...toCardFieldErrors(fieldErrors), ...localErrors }}
        disabled={busy}
        autoFocus
        onChange={(changes) => {
          setDraft((previous) => ({ ...previous, ...changes }));
          setLocalErrors({});
        }}
        onDateIncomplete={(field, value) => setIncomplete((p) => ({ ...p, [field]: value }))}
      />
    </FormDialog>
  );
}
