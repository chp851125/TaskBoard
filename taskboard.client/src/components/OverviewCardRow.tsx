import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import type { OverviewCardDto } from '../types';
import { PRIORITY_COLORS, PRIORITY_LABELS } from './boardConstants';
import { cardLink } from './cardLink';
import { formatDate } from './formatDate';
import { UserAvatar } from './UserAvatar';

/** 跨看板清單中的一張卡片；點擊前往看板並開啟卡片。 */
export function OverviewCardRow({ card }: { card: OverviewCardDto }) {
  return (
    <Box component="li">
      <ButtonBase
        component={Link}
        to={cardLink(card)}
        sx={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          textAlign: 'left',
          p: 1.25,
          bgcolor: 'background.paper',
          border: 1,
          borderColor: card.isOverdue ? 'error.main' : 'divider',
          borderRadius: 1,
          '&:hover': { bgcolor: 'action.hover' },
          '&.Mui-focusVisible': { bgcolor: 'action.focus' },
        }}
      >
        <UserAvatar name={card.assigneeName} />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 600 }}>
            {card.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {card.boardName}・{card.columnName}・{card.assigneeName ?? '未指派'}
            {card.collaboratorNames.length > 0 && `＋${card.collaboratorNames.length} 人協作`}
          </Typography>
        </Box>
        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
          <Chip
            size="small"
            variant="outlined"
            color={PRIORITY_COLORS[card.priority]}
            label={`優先級：${PRIORITY_LABELS[card.priority]}`}
          />
          <Typography
            variant="body2"
            color={card.isOverdue ? 'error' : 'text.secondary'}
            sx={{ display: 'block' }}
          >
            {card.dueDate ? formatDate(card.dueDate) : '無到期日'}
            {card.isOverdue && '（逾期）'}
          </Typography>
        </Box>
      </ButtonBase>
    </Box>
  );
}
