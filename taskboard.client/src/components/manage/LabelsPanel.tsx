import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Box from '@mui/material/Box';
import { useState } from 'react';
import { labelsApi } from '../../api/labelsApi';
import type { LabelDto } from '../../types';
import { ConfirmDialog } from '../ConfirmDialog';
import { EmptyState } from '../EmptyState';
import { LabelChip } from '../LabelChip';
import { LabelDialog } from './LabelDialog';
import type { ManagePanelProps } from './ManagePanelProps';

type Pending = { type: 'create' } | { type: 'edit' | 'delete'; label: LabelDto };

export function LabelsPanel({ board, onChanged }: ManagePanelProps) {
  const [pending, setPending] = useState<Pending | null>(null);

  return (
    <>
      <Button variant="contained" onClick={() => setPending({ type: 'create' })} sx={{ mb: 2 }}>
        新增標籤
      </Button>

      {board.labels.length === 0 ? (
        <EmptyState>此看板還沒有標籤。</EmptyState>
      ) : (
        <List aria-label="標籤">
          {board.labels.map((label) => (
            <ListItem key={label.id} divider disableGutters sx={{ gap: 1 }}>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <LabelChip label={label} />
              </Box>
              <Button size="small" onClick={() => setPending({ type: 'edit', label })}>
                編輯
              </Button>
              <Button size="small" color="error" onClick={() => setPending({ type: 'delete', label })}>
                刪除
              </Button>
            </ListItem>
          ))}
        </List>
      )}

      {(pending?.type === 'create' || pending?.type === 'edit') && (
        <LabelDialog
          boardId={board.id}
          label={pending.type === 'edit' ? pending.label : null}
          onChanged={onChanged}
          onClose={() => setPending(null)}
        />
      )}
      {pending?.type === 'delete' && (
        <ConfirmDialog
          title="刪除標籤"
          confirmLabel="刪除"
          onClose={() => setPending(null)}
          onConfirm={async () => {
            await labelsApi.remove(board.id, pending.label.id);
            await onChanged();
          }}
        >
          確定要刪除標籤「{pending.label.name}」嗎？此標籤會同時從卡片上移除。
        </ConfirmDialog>
      )}
    </>
  );
}
