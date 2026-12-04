import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { cardsApi } from '../api/cardsApi';
import { canEditCards } from '../auth/boardPermissions';
import { CardDrawer } from '../components/card/CardDrawer';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { formatDateTime } from '../components/formatDate';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { useAction } from '../hooks/useAction';
import { useBoardId } from '../hooks/useBoardId';
import { useResource } from '../hooks/useResource';
import { useSelectedCard } from '../hooks/useSelectedCard';
import { NotFoundPage } from './NotFoundPage';
import { PageError } from './PageError';

export function ArchivedCardsPage() {
  const boardId = useBoardId();
  return boardId === null ? <NotFoundPage /> : <ArchivedView boardId={boardId} />;
}

function ArchivedView({ boardId }: { boardId: number }) {
  const load = useCallback(
    async () => {
      const [board, cards] = await Promise.all([
        boardsApi.get(boardId),
        cardsApi.getArchived(boardId),
      ]);
      return { board, cards };
    },
    [boardId],
  );
  const resource = useResource(load);
  const { data, loading, reload } = resource;
  const selected = useSelectedCard();
  const { busy, error: restoreError, run, clearError } = useAction();
  const [restoringId, setRestoringId] = useState<number | null>(null);

  async function restore(cardId: number) {
    setRestoringId(cardId);
    await run(() => cardsApi.restore(boardId, cardId));
    await reload();
    setRestoringId(null);
  }

  return (
    <>
      <Button component={Link} to={`/boards/${boardId}`} size="small" sx={{ mb: 1 }}>
        ← 回看板
      </Button>
      <PageError resource={resource} />
      {loading && <LoadingState />}
      {data && (
        <>
          <PageHeader
            title={`${data.board.name}：已封存卡片`}
            description={`共 ${data.cards.length} 張`}
          />
          <ErrorAlert message={restoreError} onClose={clearError} />
          {data.cards.length === 0 ? (
            <EmptyState>沒有已封存的卡片。</EmptyState>
          ) : (
            <List aria-label="已封存卡片" sx={{ display: 'grid', gap: 1.5 }}>
              {data.cards.map((card) => (
                <ListItem
                  key={card.id}
                  component={Paper}
                  variant="outlined"
                  sx={{ gap: 1, flexWrap: 'wrap' }}
                >
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                      {card.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      欄位：{data.board.columns.find((c) => c.id === card.columnId)?.name}・最後更新：
                      {formatDateTime(card.updatedAt)}
                    </Typography>
                  </Box>
                  <Button size="small" onClick={() => selected.open(card.id)}>
                    查看
                  </Button>
                  {canEditCards(data.board.myRole) && (
                    <Button
                      size="small"
                      variant="outlined"
                      loading={restoringId === card.id}
                      disabled={busy || restoringId !== null}
                      onClick={() => void restore(card.id)}
                    >
                      還原
                    </Button>
                  )}
                </ListItem>
              ))}
            </List>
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
