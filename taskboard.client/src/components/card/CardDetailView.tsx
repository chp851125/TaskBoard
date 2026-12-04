import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useBoardCards } from '../../hooks/useBoardCards';
import type { BoardDetailDto, CardDto } from '../../types';
import { PRIORITY_COLORS, PRIORITY_LABELS } from '../boardConstants';
import { formatDate, formatDateTime } from '../formatDate';
import { LabelChip } from '../LabelChip';
import { memberName } from '../memberName';
import { UserAvatar } from '../UserAvatar';

/** 唯讀的卡片內容（檢視者、已封存卡片）。 */
export function CardDetailView({ board, card }: { board: BoardDetailDto; card: CardDto }) {
  const assignee = memberName(board, card.assigneeId);
  const collaborators = card.collaboratorIds.map((id) => memberName(board, id) ?? '（非看板成員）');
  const milestone = board.milestones.find((m) => m.id === card.milestoneId);
  const { cardTitle } = useBoardCards(board.id);
  const column = board.columns.find((c) => c.id === card.columnId)?.name;
  const labels = board.labels.filter((label) => card.labelIds.includes(label.id));

  return (
    <Box>
      <Typography variant="h6" component="h3" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
        {card.title}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, my: 1 }}>
        <Chip
          size="small"
          color={PRIORITY_COLORS[card.priority]}
          label={`優先級：${PRIORITY_LABELS[card.priority]}`}
        />
        {card.isOverdue && <Chip size="small" color="error" label="逾期" />}
        {labels.map((label) => (
          <LabelChip key={label.id} label={label} />
        ))}
      </Box>
      <Box
        component="dl"
        sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5, my: 2 }}
      >
        <Field label="欄位">{column}</Field>
        <Field label="主要負責人">
          <UserAvatar name={assignee} size={24} />
          {assignee ?? '未指派'}
        </Field>
        <Field label="協作者">{collaborators.join('、') || '無'}</Field>
        <Field label="里程碑">{milestone?.name ?? '無'}</Field>
        <Field label="開始日期">{card.startDate ? formatDate(card.startDate) : '無'}</Field>
        <Field label="到期日">{card.dueDate ? formatDate(card.dueDate) : '無'}</Field>
        <Field label="前置任務">{card.predecessorIds.map(cardTitle).join('、') || '無'}</Field>
        <Field label="完成時間">
          {card.completedAt ? formatDateTime(card.completedAt) : '尚未完成'}
        </Field>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        描述
      </Typography>
      <Typography
        sx={{
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          bgcolor: 'grey.100',
          borderRadius: 1,
          p: 1.5,
        }}
      >
        {card.description || '（沒有描述）'}
      </Typography>
    </Box>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ bgcolor: 'grey.100', borderRadius: 1, p: 1.5, minWidth: 0 }}>
      <Typography component="dt" variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Box
        component="dd"
        sx={{ m: 0, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600 }}
      >
        {children}
      </Box>
    </Box>
  );
}
