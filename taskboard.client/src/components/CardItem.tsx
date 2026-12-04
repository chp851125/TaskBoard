import { Draggable } from '@hello-pangea/dnd';
import AvatarGroup from '@mui/material/AvatarGroup';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { CardDto, LabelDto } from '../types';
import { PRIORITY_ACCENTS, PRIORITY_COLORS, PRIORITY_LABELS } from './boardConstants';
import { formatDate, formatDateTime } from './formatDate';
import { LabelChip } from './LabelChip';
import { UserAvatar } from './UserAvatar';

interface Props {
  card: CardDto;
  /** 主要負責人。 */
  assigneeName: string | null;
  collaboratorNames: string[];
  labels: LabelDto[];
  onOpen: () => void;
  /** 在欄位中的位置。 */
  index: number;
  /** 檢視者與已封存卡片為 false（B2、B7）。 */
  draggable: boolean;
  /** 移動處理中，暫時不可拖曳。 */
  dragLocked: boolean;
}

/** 看板上的卡片；點擊開啟詳細面板，可拖曳者按住移動。 */
export function CardItem({
  card,
  assigneeName,
  collaboratorNames,
  labels,
  onOpen,
  index,
  draggable,
  dragLocked,
}: Props) {
  return (
    <Draggable draggableId={String(card.id)} index={index} isDragDisabled={!draggable || dragLocked}>
      {(provided, snapshot) => (
        <Paper
          component="li"
          variant="outlined"
          ref={provided.innerRef}
          {...provided.draggableProps}
          sx={{
            mb: 1,
            overflow: 'hidden',
            ...(card.isOverdue && { borderColor: 'error.main' }),
            borderLeftWidth: 5,
            borderLeftColor: PRIORITY_ACCENTS[card.priority],
            ...(snapshot.isDragging && { boxShadow: 6 }),
          }}
        >
          <ButtonBase
            component="div"
            {...provided.dragHandleProps}
            onClick={onOpen}
            // 可拖曳的卡片把空白鍵留給拖曳，用 Enter 開啟。
            onKeyUp={(event) => {
              if (draggable && event.key === ' ') event.preventDefault();
            }}
            sx={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              p: 1.5,
              cursor: draggable ? 'grab' : 'pointer',
              '&:hover': { bgcolor: 'action.hover' },
              '&.Mui-focusVisible': { bgcolor: 'action.focus' },
            }}
          >
            {labels.length > 0 && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
                {labels.map((label) => (
                  <LabelChip key={label.id} label={label} />
                ))}
              </Box>
            )}
            <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{card.title}</Typography>
            {card.description && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  overflowWrap: 'anywhere',
                }}
              >
                {card.description}
              </Typography>
            )}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
              <Chip
                size="small"
                variant="outlined"
                color={PRIORITY_COLORS[card.priority]}
                label={`優先級：${PRIORITY_LABELS[card.priority]}`}
              />
              {card.isOverdue && <Chip size="small" color="error" label="逾期" />}
            </Box>
            <Divider sx={{ my: 1 }} />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AvatarGroup
                max={4}
                sx={{ '& .MuiAvatar-root': { width: 28, height: 28, fontSize: 11 } }}
              >
                <UserAvatar name={assigneeName} />
                {collaboratorNames.map((name, i) => (
                  <UserAvatar key={i} name={name} />
                ))}
              </AvatarGroup>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  noWrap
                  title={
                    collaboratorNames.length > 0
                      ? `主要負責人：${assigneeName}；協作者：${collaboratorNames.join('、')}`
                      : undefined
                  }
                >
                  {assigneeName ?? '未指派'}
                  {collaboratorNames.length > 0 && `（主責）＋${collaboratorNames.length} 人協作`}
                </Typography>
                <Typography
                  variant="caption"
                  color={card.isOverdue ? 'error' : 'text.secondary'}
                  sx={{ display: 'block' }}
                >
                  到期日：{card.dueDate ? formatDate(card.dueDate) : '無'}
                </Typography>
              </Box>
            </Box>
            {card.completedAt && (
              <Typography variant="caption" color="success.dark" sx={{ display: 'block', mt: 0.5 }}>
                ✓ 完成於：{formatDateTime(card.completedAt)}
              </Typography>
            )}
          </ButtonBase>
        </Paper>
      )}
    </Draggable>
  );
}
