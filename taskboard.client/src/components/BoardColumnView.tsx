import { Droppable } from '@hello-pangea/dnd';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { canEditCards } from '../auth/boardPermissions';
import type { BoardDetailDto, CardDto, ColumnDto } from '../types';
import { CardItem } from './CardItem';

interface Props {
  board: BoardDetailDto;
  column: ColumnDto;
  /** 此欄的未封存卡片，已依順序排好。 */
  cards: CardDto[];
  /** 未提供時（檢視者）不顯示新增按鈕。 */
  onAddCard?: () => void;
  onOpenCard: (cardId: number) => void;
  /** 移動處理中，暫時不可拖曳。 */
  dragLocked: boolean;
}

export function BoardColumnView({
  board,
  column,
  cards,
  onAddCard,
  onOpenCard,
  dragLocked,
}: Props) {
  const { wipLimit } = column;
  const isFull = wipLimit !== null && cards.length >= wipLimit;
  const headingId = `column-${column.id}`;

  return (
    <Droppable droppableId={String(column.id)}>
      {(provided, snapshot) => {
        // 別欄的卡片拖到已滿的欄位上方。仍可放開，原因由後端回覆（B3）。
        const blocked = isFull && snapshot.isDraggingOver && !snapshot.draggingFromThisWith;
        return (
          <Paper
            component="section"
            aria-labelledby={headingId}
            variant="outlined"
            sx={{
              width: 280,
              flexShrink: 0,
              bgcolor: snapshot.isDraggingOver ? 'grey.200' : 'grey.100',
              ...(isFull && { borderColor: 'error.main', borderWidth: 2 }),
              // 用 outline 與底色提示，不改變尺寸，避免干擾拖曳中的位置計算。
              ...(blocked && {
                bgcolor: '#fdecea',
                outline: '3px dashed',
                outlineColor: 'error.main',
                cursor: 'not-allowed',
              }),
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1.5,
                ...(isFull && { bgcolor: 'error.main', color: 'error.contrastText' }),
              }}
            >
              <Typography
                id={headingId}
                variant="subtitle1"
                component="h2"
                sx={{ fontWeight: 700, flexGrow: 1, overflowWrap: 'anywhere' }}
              >
                {column.name}
              </Typography>
              <Typography variant="body2" component="span" sx={{ whiteSpace: 'nowrap' }}>
                {wipLimit === null ? `${cards.length} 張` : `${cards.length} / ${wipLimit}`}
              </Typography>
              {isFull && (
                <Chip
                  size="small"
                  label={blocked ? '無法移入' : '已滿'}
                  sx={{ bgcolor: 'common.white', color: 'error.main' }}
                />
              )}
            </Box>
            {/* 卡片間距用 margin：拖曳套件不支援 flex gap。 */}
            <Box
              component="ul"
              ref={provided.innerRef}
              {...provided.droppableProps}
              sx={{ listStyle: 'none', m: 0, p: 1, pb: 0, minHeight: 80 }}
            >
              {cards.map((card, index) => (
                <CardItem
                  key={card.id}
                  card={card}
                  index={index}
                  draggable={canEditCards(board.myRole) && !card.isArchived}
                  dragLocked={dragLocked}
                  onOpen={() => onOpenCard(card.id)}
                  assigneeName={
                    board.members.find((m) => m.userId === card.assigneeId)?.displayName ?? null
                  }
                  labels={board.labels.filter((label) => card.labelIds.includes(label.id))}
                />
              ))}
              {cards.length === 0 && (
                <Typography
                  component="li"
                  variant="body2"
                  color="text.secondary"
                  sx={{ p: 1, visibility: snapshot.isDraggingOver ? 'hidden' : 'visible' }}
                >
                  沒有卡片
                </Typography>
              )}
              {provided.placeholder}
            </Box>
            {onAddCard && (
              <Box sx={{ px: 1, pb: 1 }}>
                {/* 欄位已滿仍可點，原因由後端回覆（B3）。 */}
                <Button
                  fullWidth
                  size="small"
                  aria-label={`在「${column.name}」新增卡片`}
                  onClick={onAddCard}
                >
                  ＋ 新增
                </Button>
              </Box>
            )}
          </Paper>
        );
      }}
    </Droppable>
  );
}
