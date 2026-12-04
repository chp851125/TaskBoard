import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { cardsApi } from '../api/cardsApi';
import { canEditCards, canManageBoard } from '../auth/boardPermissions';
import { BOARD_ROLE_LABELS } from '../components/boardConstants';
import { BoardColumnView } from '../components/BoardColumnView';
import { CardDrawer } from '../components/card/CardDrawer';
import { CreateCardDialog } from '../components/card/CreateCardDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { LoadingState } from '../components/LoadingState';
import { useBoardId } from '../hooks/useBoardId';
import { useResource } from '../hooks/useResource';
import { useSelectedCard } from '../hooks/useSelectedCard';
import type { ColumnDto } from '../types';
import { NotFoundPage } from './NotFoundPage';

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
  const { data, error, loading, reload } = useResource(load);
  const selected = useSelectedCard();
  const [addingTo, setAddingTo] = useState<ColumnDto | null>(null);

  return (
    <>
      <Button component={Link} to="/" size="small" sx={{ mb: 1 }}>
        ← 我的看板
      </Button>
      <ErrorAlert message={error} onRetry={() => void reload()} />
      {loading && <LoadingState />}
      {data && (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 1 }}>
            <Typography variant="h5" component="h1" sx={{ overflowWrap: 'anywhere' }}>
              {data.board.name}
            </Typography>
            <Chip size="small" color="primary" label={BOARD_ROLE_LABELS[data.board.myRole]} />
            <Box sx={{ flexGrow: 1 }} />
            <Button component={Link} to={`/boards/${boardId}/archived`}>
              已封存卡片
            </Button>
            {canManageBoard(data.board.myRole) && (
              <Button variant="outlined" component={Link} to={`/boards/${boardId}/manage`}>
                看板管理
              </Button>
            )}
          </Box>
          {data.board.description && (
            <Typography color="text.secondary" sx={{ mb: 2, overflowWrap: 'anywhere' }}>
              {data.board.description}
            </Typography>
          )}
          {data.board.columns.length === 0 ? (
            <EmptyState>此看板沒有任何欄位。</EmptyState>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, overflowX: 'auto', pb: 2 }}>
              {data.board.columns.map((column) => (
                <BoardColumnView
                  key={column.id}
                  board={data.board}
                  column={column}
                  onAddCard={canEditCards(data.board.myRole) ? () => setAddingTo(column) : undefined}
                  onOpenCard={selected.open}
                  cards={data.cards
                    .filter((card) => card.columnId === column.id)
                    .sort((a, b) => a.order - b.order)}
                />
              ))}
            </Box>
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
