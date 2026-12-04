import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { boardsApi } from '../../api/boardsApi';
import { useAction } from '../../hooks/useAction';
import { BoardFields } from '../BoardFields';
import { ConfirmDialog } from '../ConfirmDialog';
import { ErrorAlert } from '../ErrorAlert';
import type { ManagePanelProps } from './ManagePanelProps';

export function BoardSettingsPanel({ board, onChanged }: ManagePanelProps) {
  const [name, setName] = useState(board.name);
  const [description, setDescription] = useState(board.description);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { busy, error, run } = useAction();
  const navigate = useNavigate();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const ok = await run(async () => {
      const updated = await boardsApi.update(board.id, { name, description });
      // 後端會去除前後空白，以回傳值為準。
      setName(updated.name);
      setDescription(updated.description);
    });
    if (ok) setSaved(true);
    await onChanged();
  }

  return (
    <Box sx={{ maxWidth: 600 }}>
      <Stack component="form" spacing={2} onSubmit={handleSubmit} noValidate>
        <ErrorAlert message={error} />
        {saved && (
          <Alert severity="success" onClose={() => setSaved(false)}>
            看板設定已儲存。
          </Alert>
        )}
        <BoardFields
          name={name}
          description={description}
          onNameChange={setName}
          onDescriptionChange={setDescription}
        />
        <Box>
          <Button type="submit" variant="contained" disabled={busy}>
            儲存設定
          </Button>
        </Box>
      </Stack>

      <Divider sx={{ my: 4 }} />
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        刪除看板
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        欄位、成員、標籤、卡片、留言與活動紀錄會一併刪除，無法復原。
      </Typography>
      <Button variant="outlined" color="error" onClick={() => setDeleting(true)}>
        刪除看板
      </Button>
      {deleting && (
        <ConfirmDialog
          title="刪除看板"
          confirmLabel="確定刪除"
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await boardsApi.remove(board.id);
            navigate('/', { replace: true });
          }}
        >
          確定要刪除看板「{board.name}」嗎？此操作無法復原。
        </ConfirmDialog>
      )}
    </Box>
  );
}
