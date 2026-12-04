import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { membersApi } from '../../api/membersApi';
import { useAuth } from '../../auth/useAuth';
import { useAction } from '../../hooks/useAction';
import type { BoardMemberDto, BoardRole } from '../../types';
import { BOARD_ROLE_LABELS, BOARD_ROLES } from '../boardConstants';
import { ConfirmDialog } from '../ConfirmDialog';
import { EmptyState } from '../EmptyState';
import { ErrorAlert } from '../ErrorAlert';
import { AddMemberForm } from './AddMemberForm';
import type { ManagePanelProps } from './ManagePanelProps';

type Pending =
  | { type: 'remove'; member: BoardMemberDto }
  /** 非 Admin 調降自己的角色，會失去管理權限。 */
  | { type: 'demoteSelf'; member: BoardMemberDto; role: BoardRole };

export function MembersPanel({ board, onChanged }: ManagePanelProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { busy, error, run, clearError } = useAction();
  const [pending, setPending] = useState<Pending | null>(null);

  const isSelfLosingAccess = (userId: number) => userId === user?.id && user.role !== 'admin';

  async function changeRole(member: BoardMemberDto, role: BoardRole) {
    await membersApi.changeRole(board.id, member.userId, { role });
    await onChanged();
  }

  async function remove(member: BoardMemberDto) {
    await membersApi.remove(board.id, member.userId);
    // 移除自己後就看不到這個看板了。
    if (isSelfLosingAccess(member.userId)) navigate('/', { replace: true });
    else await onChanged();
  }

  function handleRoleChange(member: BoardMemberDto, role: BoardRole) {
    if (isSelfLosingAccess(member.userId) && role !== 'owner') {
      clearError();
      setPending({ type: 'demoteSelf', member, role });
      return;
    }
    void run(() => changeRole(member, role));
  }

  return (
    <>
      <AddMemberForm
        key={board.members.map((m) => m.userId).join()}
        board={board}
        onChanged={onChanged}
      />
      <ErrorAlert message={error} onClose={clearError} />
      {board.members.length === 0 ? (
        <EmptyState>此看板沒有成員。</EmptyState>
      ) : (
        <TableContainer>
          <Table size="small" aria-label="看板成員">
            <TableHead>
              <TableRow>
                <TableCell>名稱</TableCell>
                <TableCell>帳號</TableCell>
                <TableCell>看板角色</TableCell>
                <TableCell align="right">操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {board.members.map((member) => (
                <TableRow key={member.userId}>
                  <TableCell>
                    {member.displayName}
                    {member.userId === user?.id && (
                      <Typography component="span" color="text.secondary">
                        （我）
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{member.username}</TableCell>
                  <TableCell>
                    <TextField
                      select
                      size="small"
                      value={member.role}
                      disabled={busy}
                      onChange={(e) => handleRoleChange(member, e.target.value as BoardRole)}
                      slotProps={{
                        select: { SelectDisplayProps: { 'aria-label': `${member.displayName}的角色` } },
                      }}
                      sx={{ minWidth: 120 }}
                    >
                      {BOARD_ROLES.map((role) => (
                        <MenuItem key={role} value={role}>
                          {BOARD_ROLE_LABELS[role]}
                        </MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell align="right">
                    <Box sx={{ whiteSpace: 'nowrap' }}>
                      <Button
                        color="error"
                        disabled={busy}
                        onClick={() => setPending({ type: 'remove', member })}
                      >
                        移除
                      </Button>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {pending?.type === 'remove' && (
        <ConfirmDialog
          title="移除成員"
          confirmLabel="移除"
          onClose={() => setPending(null)}
          onConfirm={() => remove(pending.member)}
        >
          確定要將「{pending.member.displayName}」移出看板嗎？此成員會從卡片的負責人與協作者中移除；
          由其主要負責的卡片改由第一位協作者遞補，沒有協作者則清空指派。
        </ConfirmDialog>
      )}
      {pending?.type === 'demoteSelf' && (
        <ConfirmDialog
          title="調降自己的角色"
          confirmLabel="確定調降"
          onClose={() => setPending(null)}
          onConfirm={() => changeRole(pending.member, pending.role)}
        >
          改為「{BOARD_ROLE_LABELS[pending.role]}」後，您將無法再管理此看板。
        </ConfirmDialog>
      )}
    </>
  );
}
