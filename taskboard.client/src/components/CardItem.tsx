import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { CardDto, LabelDto } from '../types';
import { PRIORITY_COLORS, PRIORITY_LABELS } from './boardConstants';
import { LabelChip } from './LabelChip';

interface Props {
  card: CardDto;
  assigneeName: string | null;
  labels: LabelDto[];
}

/** 看板上的卡片（唯讀顯示）。 */
export function CardItem({ card, assigneeName, labels }: Props) {
  return (
    <Paper
      component="li"
      variant="outlined"
      sx={{
        p: 1.5,
        ...(card.isOverdue && { borderColor: 'error.main', borderLeftWidth: 4 }),
      }}
    >
      <Typography sx={{ fontWeight: 600, mb: 1, overflowWrap: 'anywhere' }}>{card.title}</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
        <Chip
          size="small"
          color={PRIORITY_COLORS[card.priority]}
          label={`優先級：${PRIORITY_LABELS[card.priority]}`}
        />
        {labels.map((label) => (
          <LabelChip key={label.id} label={label} />
        ))}
      </Box>
      <Typography variant="body2" color="text.secondary">
        指派人：{assigneeName ?? '未指派'}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="body2" color={card.isOverdue ? 'error' : 'text.secondary'}>
          到期日：{card.dueDate?.replaceAll('-', '/') ?? '無'}
        </Typography>
        {card.isOverdue && <Chip size="small" color="error" label="逾期" />}
      </Box>
    </Paper>
  );
}
