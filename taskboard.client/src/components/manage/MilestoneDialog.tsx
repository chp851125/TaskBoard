import TextField from '@mui/material/TextField';
import { useState } from 'react';
import { milestonesApi } from '../../api/milestonesApi';
import { useAction } from '../../hooks/useAction';
import type { MilestoneDto } from '../../types';
import { MILESTONE_NAME_MAX } from '../boardConstants';
import { FormDialog } from '../FormDialog';

interface Props {
  boardId: number;
  /** null 代表新增。 */
  milestone: MilestoneDto | null;
  onChanged: () => Promise<void>;
  onClose: () => void;
}

export function MilestoneDialog({ boardId, milestone, onChanged, onClose }: Props) {
  const [name, setName] = useState(milestone?.name ?? '');
  const [dueDate, setDueDate] = useState(milestone?.dueDate ?? '');
  const [missingDate, setMissingDate] = useState(false);
  const { busy, error, run } = useAction();

  async function submit() {
    if (!dueDate) {
      setMissingDate(true);
      return;
    }
    const request = { name, dueDate };
    const ok = await run(() =>
      milestone
        ? milestonesApi.update(boardId, milestone.id, request)
        : milestonesApi.create(boardId, request),
    );
    await onChanged();
    if (ok) onClose();
  }

  return (
    <FormDialog
      title={milestone ? '編輯里程碑' : '新增里程碑'}
      submitLabel="儲存"
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <TextField
        label="里程碑名稱"
        required
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        slotProps={{ htmlInput: { maxLength: MILESTONE_NAME_MAX } }}
      />
      <TextField
        type="date"
        label="里程碑日期"
        required
        value={dueDate}
        error={missingDate && !dueDate}
        helperText={missingDate && !dueDate ? '請指定里程碑日期。' : undefined}
        onChange={(e) => setDueDate(e.target.value)}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: '9999-12-31' } }}
      />
    </FormDialog>
  );
}
