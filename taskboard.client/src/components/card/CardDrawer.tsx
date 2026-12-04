import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useCallback, useRef, useState } from 'react';
import { cardsApi } from '../../api/cardsApi';
import { useResource } from '../../hooks/useResource';
import type { BoardDetailDto, CardDto } from '../../types';
import { ErrorAlert } from '../ErrorAlert';
import { FormDialog } from '../FormDialog';
import { LoadingState } from '../LoadingState';
import { CardActivities } from './CardActivities';
import { CardComments } from './CardComments';
import { CardEditor, type EditorStatus } from './CardEditor';

const SECTION = { p: 2, mb: 2 } as const;

interface Props {
  board: BoardDetailDto;
  cardId: number;
  onChanged: () => Promise<void>;
  onClose: () => void;
}

/** 卡片詳細面板（側邊抽屜）。以 key={cardId} 掛載。 */
export function CardDrawer({ board, cardId, onChanged, onClose }: Props) {
  const load = useCallback(() => cardsApi.get(board.id, cardId), [board.id, cardId]);
  const { data, error, loading, reload } = useResource(load);
  const status = useRef<EditorStatus>({ dirty: false, busy: false });
  const hasCommentDraft = useRef(false);
  const [confirming, setConfirming] = useState(false);

  const handleStatus = useCallback((next: EditorStatus) => {
    status.current = next;
  }, []);
  const handleCommentDraft = useCallback((hasDraft: boolean) => {
    hasCommentDraft.current = hasDraft;
  }, []);

  function requestClose() {
    if (status.current.busy) return;
    if (status.current.dirty || hasCommentDraft.current) setConfirming(true);
    else onClose();
  }

  return (
    <Drawer
      anchor="right"
      open
      onClose={requestClose}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-labelledby': 'card-drawer-title',
          sx: { width: { xs: '100%', sm: 520 }, bgcolor: 'background.default' },
        },
      }}
    >
      <Box sx={{ px: 2, pb: 2 }}>
        {/* 標題列固定在頂端：全螢幕時捲到哪裡都能關閉。 */}
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 'appBar',
            bgcolor: 'background.default',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            py: 2,
          }}
        >
          <Typography id="card-drawer-title" variant="h6" component="h2" sx={{ flexGrow: 1 }}>
            卡片詳細
          </Typography>
          <Button onClick={requestClose}>關閉</Button>
        </Box>
        <ErrorAlert message={error} onRetry={() => void reload()} />
        {loading && <LoadingState />}
        {data && (
          <CardContent
            board={board}
            initialCard={data}
            onChanged={onChanged}
            onStatusChange={handleStatus}
            onCommentDraftChange={handleCommentDraft}
          />
        )}
      </Box>

      {confirming && (
        <FormDialog
          title="放棄未儲存的內容？"
          submitLabel="放棄並關閉"
          submitColor="error"
          busy={false}
          error={null}
          onSubmit={onClose}
          onClose={() => setConfirming(false)}
        >
          <Typography>尚未儲存的修改或尚未送出的留言會遺失。</Typography>
        </FormDialog>
      )}
    </Drawer>
  );
}

interface ContentProps {
  board: BoardDetailDto;
  initialCard: CardDto;
  onChanged: () => Promise<void>;
  onStatusChange: (status: EditorStatus) => void;
  onCommentDraftChange: (hasDraft: boolean) => void;
}

function CardContent({
  board,
  initialCard,
  onChanged,
  onStatusChange,
  onCommentDraftChange,
}: ContentProps) {
  // 編輯區回報的最新卡片，讓留言區跟著封存狀態切換。
  const [card, setCard] = useState(initialCard);
  const [addedComments, setAddedComments] = useState(0);

  return (
    <>
      <Paper variant="outlined" sx={SECTION}>
        <CardEditor
          board={board}
          initialCard={initialCard}
          onChanged={onChanged}
          onCardChange={setCard}
          onStatusChange={onStatusChange}
        />
      </Paper>
      <Paper variant="outlined" sx={SECTION}>
        <CardComments
          card={card}
          role={board.myRole}
          onDraftChange={onCommentDraftChange}
          onAdded={() => setAddedComments((count) => count + 1)}
        />
      </Paper>
      <Paper variant="outlined" sx={SECTION}>
        <CardActivities
          boardId={card.boardId}
          cardId={card.id}
          revision={`${card.version}:${addedComments}`}
        />
      </Paper>
    </>
  );
}
