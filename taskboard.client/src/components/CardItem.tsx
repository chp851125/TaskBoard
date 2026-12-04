import { Draggable } from '@hello-pangea/dnd';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { CardDto, LabelDto } from '../types';
import { PRIORITY_COLORS, PRIORITY_LABELS } from './boardConstants';
import { formatDate, formatDateTime } from './formatDate';
import { LabelChip } from './LabelChip';

interface Props {
  card: CardDto;
  assigneeName: string | null;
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
            ...(card.isOverdue && { borderColor: 'error.main', borderLeftWidth: 4 }),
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
            <Typography sx={{ fontWeight: 600, mb: 1, overflowWrap: 'anywhere' }}>
              {card.title}
            </Typography>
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
                到期日：{card.dueDate ? formatDate(card.dueDate) : '無'}
              </Typography>
              {card.isOverdue && <Chip size="small" color="error" label="逾期" />}
            </Box>
            {card.completedAt && (
              <Typography variant="body2" color="text.secondary">
                完成於：{formatDateTime(card.completedAt)}
              </Typography>
            )}
          </ButtonBase>
        </Paper>
      )}
    </Draggable>
  );
}
