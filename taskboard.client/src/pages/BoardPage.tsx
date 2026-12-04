import { DragDropContext } from '@hello-pangea/dnd';
import AvatarGroup from '@mui/material/AvatarGroup';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { cardsApi } from '../api/cardsApi';
import { canEditCards, canManageBoard } from '../auth/boardPermissions';
import { BOARD_ROLE_LABELS } from '../components/boardConstants';
import { BoardFilterBar } from '../components/BoardFilterBar';
import { BoardColumnView } from '../components/BoardColumnView';
import { CardDrawer } from '../components/card/CardDrawer';
import { CreateCardDialog } from '../components/card/CreateCardDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { UserAvatar } from '../components/UserAvatar';
import { useBoardDnd } from '../hooks/useBoardDnd';
import { useBoardId } from '../hooks/useBoardId';
import { useCardFilter } from '../hooks/useCardFilter';
import { useFilteredCardIds } from '../hooks/useFilteredCardIds';
import { useResource } from '../hooks/useResource';
import { useSelectedCard } from '../hooks/useSelectedCard';
import type { CardDto, ColumnDto } from '../types';
import { NotFoundPage } from './NotFoundPage';
import { PageError } from './PageError';

const NO_CARDS: CardDto[] = [];
const DRAG_INSTRUCTIONS = '按空白鍵拿起卡片，用方向鍵移動，再按空白鍵放下，按 Esc 取消。按 Enter 開啟卡片。';

export function BoardPage() {
  const boardId = useBoardId();
  return boardId === null ? <NotFoundPage /> : <BoardView boardId={boardId} />;
}

function BoardView({ boardId }: { boardId: number }) {
  const load = useCallback(
    async () => {
      const [board, cards] = await Promise.all([boardsApi.get(boardId), cardsApi.getAll(boardId)]);
      return { board, cards };
    },
    [boardId],
  );
  const resource = useResource(load);
  const { data, loading, reload } = resource;
  const cardFilter = useCardFilter();
  const filtering = cardFilter.activeCount > 0;
  const filtered = useFilteredCardIds({
    boardId,
    filter: cardFilter.filter,
    active: filtering,
    cards: data?.cards,
  });
  const { visibleIds } = filtered;
  const dnd = useBoardDnd({
    boardId,
    cards: data?.cards ?? NO_CARDS,
    reload,
    visibleIds: visibleIds ?? null,
  });
  const selected = useSelectedCard();
  const [addingTo, setAddingTo] = useState<ColumnDto | null>(null);

  return (
    <>
      <Button component={Link} to="/" size="small" sx={{ mb: 1 }}>
        ← 我的看板
      </Button>
      <PageError resource={resource} />
      <ErrorAlert message={dnd.error} onClose={dnd.clearError} />
      {loading && <LoadingState />}
      {data && (
        <>
          <PageHeader
            title={data.board.name}
            description={data.board.description}
            badge={<Chip size="small" color="primary" label={BOARD_ROLE_LABELS[data.board.myRole]} />}
            actions={
              <>
                <AvatarGroup
                  max={6}
                  sx={{ mr: 1, '& .MuiAvatar-root': { width: 32, height: 32, fontSize: 12 } }}
                >
                  {data.board.members.map((member) => (
                    <UserAvatar key={member.userId} name={member.displayName} size={32} />
                  ))}
                </AvatarGroup>
                <Button component={Link} to={`/boards/${boardId}/gantt`}>
                  甘特圖
                </Button>
                <Button component={Link} to={`/delays?boardId=${boardId}`}>
                  落後分析
                </Button>
                <Button component={Link} to={`/boards/${boardId}/activities`}>
                  活動紀錄
                </Button>
                <Button component={Link} to={`/boards/${boardId}/archived`}>
                  已封存卡片
                </Button>
                {canManageBoard(data.board.myRole) && (
                  <Button variant="outlined" component={Link} to={`/boards/${boardId}/manage`}>
                    看板管理
                  </Button>
                )}
              </>
            }
          />
          <Paper variant="outlined" sx={{ p: 1.5, mb: 2 }}>
            <BoardFilterBar board={data.board} {...cardFilter} />
          </Paper>
          {filtering && (
            <>
              <ErrorAlert message={filtered.error} onRetry={() => void filtered.reload()} />
              {/* 固定保留一行：拖曳中不可改變版面尺寸。 */}
              <Typography
                role="status"
                variant="body2"
                color="text.secondary"
                sx={{ mb: 1, minHeight: 20 }}
              >
                {visibleIds &&
                  (visibleIds.size === 0
                    ? '沒有符合篩選條件的卡片。'
                    : `符合條件的卡片：${visibleIds.size} 張`)}
              </Typography>
            </>
          )}
          {visibleIds === undefined ? (
            !filtered.error && <LoadingState />
          ) : data.board.columns.length === 0 ? (
            <EmptyState>此看板沒有任何欄位。</EmptyState>
          ) : (
            <DragDropContext {...dnd.handlers} dragHandleUsageInstructions={DRAG_INSTRUCTIONS}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, overflowX: 'auto', pb: 2 }}>
                {data.board.columns.map((column) => (
                  <BoardColumnView
                    key={column.id}
                    board={data.board}
                    column={column}
                    onAddCard={canEditCards(data.board.myRole) ? () => setAddingTo(column) : undefined}
                    onOpenCard={selected.open}
                    dragLocked={dnd.moving}
                    filtered={filtering}
                    totalCount={dnd.cards.filter((card) => card.columnId === column.id).length}
                    cards={dnd.cards
                      .filter(
                        (card) =>
                          card.columnId === column.id && (!visibleIds || visibleIds.has(card.id)),
                      )
                      .sort((a, b) => a.order - b.order)}
                  />
                ))}
              </Box>
            </DragDropContext>
          )}
          {addingTo && (
            <CreateCardDialog
              board={data.board}
              column={addingTo}
              onChanged={reload}
              onClose={() => setAddingTo(null)}
            />
          )}
          {selected.cardId !== null && (
            <CardDrawer
              key={selected.cardId}
              board={data.board}
              cardId={selected.cardId}
              onChanged={reload}
              onClose={selected.close}
            />
          )}
        </>
      )}
    </>
  );
}
