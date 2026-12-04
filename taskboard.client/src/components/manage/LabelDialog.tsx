import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import { useState } from 'react';
import { labelsApi } from '../../api/labelsApi';
import { useAction } from '../../hooks/useAction';
import type { LabelDto } from '../../types';
import { DEFAULT_LABEL_COLOR, LABEL_NAME_MAX } from '../boardConstants';
import { FormDialog } from '../FormDialog';
import { LabelChip } from '../LabelChip';

interface Props {
  boardId: number;
  /** null 代表新增。 */
  label: LabelDto | null;
  onChanged: () => Promise<void>;
  onClose: () => void;
}

export function LabelDialog({ boardId, label, onChanged, onClose }: Props) {
  const [name, setName] = useState(label?.name ?? '');
  const [color, setColor] = useState(label?.color ?? DEFAULT_LABEL_COLOR);
  const { busy, error, run } = useAction();

  async function submit() {
    const request = { name, color };
    const ok = await run(() =>
      label ? labelsApi.update(boardId, label.id, request) : labelsApi.create(boardId, request),
    );
    await onChanged();
    if (ok) onClose();
  }

  return (
    <FormDialog
      title={label ? '編輯標籤' : '新增標籤'}
      submitLabel="儲存"
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <TextField
        label="標籤名稱"
        required
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        slotProps={{ htmlInput: { maxLength: LABEL_NAME_MAX } }}
      />
      <TextField
        label="標籤顏色"
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
      />
      <Box>
        <LabelChip label={{ name: name.trim() || '預覽', color }} />
      </Box>
    </FormDialog>
  );
}
