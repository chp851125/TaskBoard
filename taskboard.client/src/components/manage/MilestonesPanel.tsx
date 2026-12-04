import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import { useState } from 'react';
import { milestonesApi } from '../../api/milestonesApi';
import type { MilestoneDto } from '../../types';
import { ConfirmDialog } from '../ConfirmDialog';
import { EmptyState } from '../EmptyState';
import { formatDate } from '../formatDate';
import type { ManagePanelProps } from './ManagePanelProps';
import { MilestoneDialog } from './MilestoneDialog';

type Pending = { type: 'create' } | { type: 'edit' | 'delete'; milestone: MilestoneDto };

export function MilestonesPanel({ board, onChanged }: ManagePanelProps) {
  const [pending, setPending] = useState<Pending | null>(null);

  return (
    <>
      <Button variant="contained" onClick={() => setPending({ type: 'create' })} sx={{ mb: 2 }}>
        新增里程碑
      </Button>

      {board.milestones.length === 0 ? (
        <EmptyState>此看板還沒有里程碑。</EmptyState>
      ) : (
        <List aria-label="里程碑">
          {board.milestones.map((milestone) => (
            <ListItem key={milestone.id} divider disableGutters sx={{ gap: 1 }}>
              <ListItemText primary={milestone.name} secondary={formatDate(milestone.dueDate)} />
              <Button size="small" onClick={() => setPending({ type: 'edit', milestone })}>
                編輯
              </Button>
              <Button
                size="small"
                color="error"
                onClick={() => setPending({ type: 'delete', milestone })}
              >
                刪除
              </Button>
            </ListItem>
          ))}
        </List>
      )}

      {(pending?.type === 'create' || pending?.type === 'edit') && (
        <MilestoneDialog
          boardId={board.id}
          milestone={pending.type === 'edit' ? pending.milestone : null}
          onChanged={onChanged}
          onClose={() => setPending(null)}
        />
      )}
      {pending?.type === 'delete' && (
        <ConfirmDialog
          title="刪除里程碑"
          confirmLabel="刪除"
          onClose={() => setPending(null)}
          onConfirm={async () => {
            await milestonesApi.remove(board.id, pending.milestone.id);
            await onChanged();
          }}
        >
          確定要刪除里程碑「{pending.milestone.name}」嗎？卡片會保留，只清除里程碑設定。
        </ConfirmDialog>
      )}
    </>
  );
}
