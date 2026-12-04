import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/ApiError';
import { devApi } from '../api/devApi';
import { useAuth } from '../auth/useAuth';
import type { UserDto } from '../types';
import { GLOBAL_ROLE_LABELS } from './roleLabels';

interface Message {
  severity: 'success' | 'error';
  text: string;
}

/** 僅開發模式顯示：快速切換使用者、重置測試資料。onReset 用來讓畫面重新載入資料。 */
export function DevToolbar({ onReset }: { onReset: () => void }) {
  const { user, signIn } = useAuth();
  const [users, setUsers] = useState<UserDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  const showError = useCallback((error: unknown) => {
    setMessage({ severity: 'error', text: getErrorMessage(error) });
  }, []);

  const loadUsers = useCallback(() => {
    devApi.getUsers().then(setUsers, showError);
  }, [showError]);

  useEffect(loadUsers, [loadUsers]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  const switchUser = (userId: number) => run(async () => signIn(await devApi.switchUser(userId)));

  const reset = () =>
    run(async () => {
      await devApi.reset();
      onReset();
      loadUsers();
      setMessage({ severity: 'success', text: '測試資料已重置。' });
    });

  return (
    <Paper
      component="aside"
      aria-label="開發工具列"
      square
      elevation={8}
      sx={{ position: { xs: 'static', sm: 'sticky' }, bottom: 0, mt: 'auto', p: 1.5, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}
    >
      <Chip color="warning" size="small" label="DEV" />
      <TextField
        select
        size="small"
        label="快速切換使用者"
        value={users.some((u) => u.id === user?.id) ? String(user?.id) : ''}
        onChange={(e) => switchUser(Number(e.target.value))}
        disabled={busy}
        sx={{ minWidth: 260 }}
        slotProps={{ select: { onOpen: () => users.length === 0 && loadUsers() } }}
      >
        {users.map((u) => (
          <MenuItem key={u.id} value={String(u.id)}>
            {u.displayName}（{u.username}／{GLOBAL_ROLE_LABELS[u.role]}）
          </MenuItem>
        ))}
      </TextField>
      <Button variant="outlined" color="warning" onClick={reset} disabled={busy}>
        重置測試資料
      </Button>
      {message && (
        <Alert severity={message.severity} onClose={() => setMessage(null)} sx={{ py: 0 }}>
          {message.text}
        </Alert>
      )}
    </Paper>
  );
}
