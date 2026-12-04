import TextField from '@mui/material/TextField';
import { useState } from 'react';
import { columnsApi } from '../../api/columnsApi';
import { useAction } from '../../hooks/useAction';
import type { ColumnDto } from '../../types';
import { COLUMN_NAME_MAX } from '../boardConstants';
import { FormDialog } from '../FormDialog';

interface Props {
  column: ColumnDto;
  onChanged: () => Promise<void>;
  onClose: () => void;
}

export function EditColumnDialog({ column, onChanged, onClose }: Props) {
  const [name, setName] = useState(column.name);
  const [wip, setWip] = useState(column.wipLimit?.toString() ?? '');
  const { busy, error, run } = useAction();

  const wipText = wip.trim();
  const wipInvalid = wipText !== '' && !/^[1-9]\d{0,3}$/.test(wipText);

  async function submit() {
    if (wipInvalid) return;
    const wipLimit = wipText === '' ? null : Number(wipText);
    const ok = await run(async () => {
      await columnsApi.rename(column.boardId, column.id, { name });
      if (wipLimit !== column.wipLimit) {
        await columnsApi.setWipLimit(column.boardId, column.id, { wipLimit });
      }
    });
    await onChanged();
    if (ok) onClose();
  }

  return (
    <FormDialog
      title="編輯欄位"
      submitLabel="儲存"
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <TextField
        label="欄位名稱"
        required
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        slotProps={{ htmlInput: { maxLength: COLUMN_NAME_MAX } }}
      />
      <TextField
        label="WIP 上限"
        value={wip}
        onChange={(e) => setWip(e.target.value)}
        disabled={column.isDoneColumn}
        error={wipInvalid}
        helperText={
          column.isDoneColumn
            ? '完成欄不可設定 WIP 上限。'
            : wipInvalid
              ? '請輸入 1～9999 的整數，或留空表示不限。'
              : '留空表示不限。'
        }
        slotProps={{ htmlInput: { inputMode: 'numeric' } }}
      />
    </FormDialog>
  );
}
