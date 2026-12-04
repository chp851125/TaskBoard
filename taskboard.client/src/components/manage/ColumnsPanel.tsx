import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import TextField from '@mui/material/TextField';
import { useState, type SubmitEvent } from 'react';
import { columnsApi } from '../../api/columnsApi';
import { useAction } from '../../hooks/useAction';
import type { ColumnDto } from '../../types';
import { COLUMN_NAME_MAX } from '../boardConstants';
import { ConfirmDialog } from '../ConfirmDialog';
import { EmptyState } from '../EmptyState';
import { ErrorAlert } from '../ErrorAlert';
import { EditColumnDialog } from './EditColumnDialog';
import type { ManagePanelProps } from './ManagePanelProps';

type Pending = { type: 'edit' | 'delete'; column: ColumnDto };

export function ColumnsPanel({ board, onChanged }: ManagePanelProps) {
  const [name, setName] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const { busy, error, run, clearError } = useAction();

  async function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await run(() => columnsApi.create(board.id, { name }))) setName('');
    await onChanged();
  }

  async function move(column: ColumnDto, order: number) {
    await run(() => columnsApi.move(board.id, column.id, { order }));
    await onChanged();
  }

  return (
    <>
      <Box
        component="form"
        onSubmit={handleAdd}
        noValidate
        sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', mb: 2 }}
      >
        <TextField
          size="small"
          label="新欄位名稱"
          value={name}
          onChange={(e) => setName(e.target.value)}
          slotProps={{ htmlInput: { maxLength: COLUMN_NAME_MAX } }}
        />
        <Button type="submit" variant="contained" disabled={busy || !name.trim()}>
          新增欄位
        </Button>
      </Box>
      <ErrorAlert message={error} onClose={clearError} />

      {board.columns.length === 0 ? (
        <EmptyState>此看板沒有任何欄位。</EmptyState>
      ) : (
        <List aria-label="欄位">
          {board.columns.map((column, index) => (
            <ListItem key={column.id} divider disableGutters sx={{ flexWrap: 'wrap', gap: 1 }}>
              <ListItemText
                primary={
                  <>
                    {column.name}
                    {column.isDoneColumn && (
                      <Chip size="small" color="success" label="完成欄" sx={{ ml: 1 }} />
                    )}
                  </>
                }
                secondary={`WIP 上限：${column.wipLimit ?? '不限'}`}
                sx={{ minWidth: 160 }}
              />
              <Button
                size="small"
                aria-label={`將${column.name}往前移`}
                disabled={busy || index === 0}
                onClick={() => void move(column, index - 1)}
              >
                往前
              </Button>
              <Button
                size="small"
                aria-label={`將${column.name}往後移`}
                disabled={busy || index === board.columns.length - 1}
                onClick={() => void move(column, index + 1)}
              >
                往後
              </Button>
              <Button size="small" disabled={busy} onClick={() => setPending({ type: 'edit', column })}>
                編輯
              </Button>
              {/* 完成欄不可刪（B3）；仍有卡片的欄位由後端拒絕。 */}
              <Button
                size="small"
                color="error"
                disabled={busy || column.isDoneColumn}
                onClick={() => setPending({ type: 'delete', column })}
              >
                刪除
              </Button>
            </ListItem>
          ))}
        </List>
      )}

      {pending?.type === 'edit' && (
        <EditColumnDialog
          column={pending.column}
          onChanged={onChanged}
          onClose={() => setPending(null)}
        />
      )}
      {pending?.type === 'delete' && (
        <ConfirmDialog
          title="刪除欄位"
          confirmLabel="刪除"
          onClose={() => setPending(null)}
          onConfirm={async () => {
            await columnsApi.remove(board.id, pending.column.id);
            await onChanged();
          }}
        >
          確定要刪除欄位「{pending.column.name}」嗎？欄位內不可有任何卡片（含已封存）。
        </ConfirmDialog>
      )}
    </>
  );
}
