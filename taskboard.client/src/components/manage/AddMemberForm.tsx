import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useCallback, useState, type SubmitEvent } from 'react';
import { membersApi } from '../../api/membersApi';
import { useAction } from '../../hooks/useAction';
import { useResource } from '../../hooks/useResource';
import type { BoardRole } from '../../types';
import { BOARD_ROLE_LABELS, BOARD_ROLES } from '../boardConstants';
import { ErrorAlert } from '../ErrorAlert';
import type { ManagePanelProps } from './ManagePanelProps';

/** 可加入的名單只在掛載時抓取；成員增減時由上層換 key 重新掛載。 */
export function AddMemberForm({ board, onChanged }: ManagePanelProps) {
  const load = useCallback(() => membersApi.getCandidates(board.id), [board.id]);
  const { data: candidates, error: loadError, loading, reload } = useResource(load);
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<BoardRole>('editor');
  const { busy, error, run, clearError } = useAction();

  const selected = candidates?.some((c) => String(c.userId) === userId) ? userId : '';

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await run(() => membersApi.add(board.id, { userId: Number(selected), role }))) {
      setUserId('');
    }
    await onChanged();
  }

  return (
    <Box sx={{ mb: 3 }}>
      <ErrorAlert message={loadError} onRetry={() => void reload()} />
      <ErrorAlert message={error} onClose={clearError} />
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}
      >
        <TextField
          select
          size="small"
          label="使用者"
          value={selected}
          onChange={(e) => setUserId(e.target.value)}
          disabled={loading || !candidates?.length}
          sx={{ minWidth: 240 }}
        >
          {(candidates ?? []).map((c) => (
            <MenuItem key={c.userId} value={String(c.userId)}>
              {c.displayName}（{c.username}）
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="角色"
          value={role}
          onChange={(e) => setRole(e.target.value as BoardRole)}
          sx={{ minWidth: 120 }}
        >
          {BOARD_ROLES.map((r) => (
            <MenuItem key={r} value={r}>
              {BOARD_ROLE_LABELS[r]}
            </MenuItem>
          ))}
        </TextField>
        <Button type="submit" variant="contained" disabled={busy || !selected}>
          新增成員
        </Button>
        {candidates?.length === 0 && (
          <Typography color="text.secondary">所有使用者都已是成員。</Typography>
        )}
      </Box>
    </Box>
  );
}
