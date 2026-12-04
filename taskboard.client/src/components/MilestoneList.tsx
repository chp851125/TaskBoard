import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import type { MilestoneProgressDto } from '../types';
import { MILESTONE_STATUS_COLORS, MILESTONE_STATUS_LABELS } from './delayLabels';
import { formatDate } from './formatDate';

interface Props {
  milestones: MilestoneProgressDto[];
  /** 跨看板時顯示看板名稱。 */
  showBoard?: boolean;
}

export function MilestoneList({ milestones, showBoard }: Props) {
  if (milestones.length === 0) return <Typography color="text.secondary">沒有里程碑。</Typography>;
  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
      {milestones.map((m) => (
        <Box component="li" key={m.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Chip size="small" color={MILESTONE_STATUS_COLORS[m.status]} label={MILESTONE_STATUS_LABELS[m.status]} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
              ◆ {m.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {showBoard && `${m.boardName}・`}
              {formatDate(m.dueDate)}・完成 {m.doneCount} / {m.totalCount}
              {m.problemCount > 0 && `・${m.problemCount} 張卡片可能趕不上`}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
