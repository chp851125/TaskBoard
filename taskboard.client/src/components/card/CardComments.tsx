import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useCallback, useState, type SubmitEvent } from 'react';
import { commentsApi } from '../../api/commentsApi';
import { canDeleteComment, canEditCards } from '../../auth/boardPermissions';
import { useAuth } from '../../auth/useAuth';
import { useAction } from '../../hooks/useAction';
import { useResource } from '../../hooks/useResource';
import type { BoardRole, CardDto, CommentDto } from '../../types';
import { COMMENT_MAX } from '../boardConstants';
import { ConfirmDialog } from '../ConfirmDialog';
import { ErrorAlert } from '../ErrorAlert';
import { formatDateTime } from '../formatDate';
import { LoadingState } from '../LoadingState';
import { UserAvatar } from '../UserAvatar';

interface Props {
  card: CardDto;
  role: BoardRole;
  /** 輸入框內是否有尚未送出的文字。 */
  onDraftChange: (hasDraft: boolean) => void;
  /** 成功新增留言後呼叫。 */
  onAdded: () => void;
}

/** 留言清單、新增與刪除（B7、B8）。 */
export function CardComments({ card, role, onDraftChange, onAdded }: Props) {
  const { user } = useAuth();
  const load = useCallback(() => commentsApi.getAll(card.boardId, card.id), [card.boardId, card.id]);
  const { data: comments, error: loadError, loading, reload } = useResource(load);
  const [content, setContent] = useState('');
  const [contentError, setContentError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CommentDto | null>(null);
  const { busy, error, fieldErrors, run, clearError } = useAction();

  const writable = canEditCards(role) && !card.isArchived;
  const inputError = contentError ?? Object.values(fieldErrors).flat().join(' ');

  function change(value: string) {
    setContent(value);
    setContentError(null);
    onDraftChange(value.trim() !== '');
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // 留言區在卡片表單之外，不會連帶送出卡片。
    if (busy) return;
    if (!content.trim()) {
      setContentError('請輸入留言內容。');
      return;
    }
    if (await run(() => commentsApi.create(card.boardId, card.id, { content }))) {
      change('');
      onAdded();
    }
    await reload();
  }

  return (
    <Box component="section" aria-labelledby="card-comments">
      <Typography id="card-comments" variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
        留言
      </Typography>
      <ErrorAlert message={loadError} onRetry={() => void reload()} />
      {loading && <LoadingState />}
      {comments?.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
          還沒有留言。
        </Typography>
      )}
      <List aria-label="留言清單">
        {comments?.map((comment) => (
          <ListItem key={comment.id} disableGutters sx={{ alignItems: 'flex-start', gap: 1 }}>
            <UserAvatar name={comment.authorName} />
            <Box sx={{ flexGrow: 1, minWidth: 0, bgcolor: 'grey.100', borderRadius: 1, p: 1.25 }}>
              <Typography variant="body2" color="text.secondary">
                {comment.authorName}・{formatDateTime(comment.createdAt)}
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {comment.content}
              </Typography>
            </Box>
            {writable && user && canDeleteComment(role, comment, user.id) && (
              <Button size="small" color="error" onClick={() => setDeleting(comment)}>
                刪除
              </Button>
            )}
          </ListItem>
        ))}
      </List>

      <ErrorAlert message={error} onClose={clearError} />
      {writable && (
        <Box component="form" onSubmit={(e: SubmitEvent<HTMLFormElement>) => void submit(e)} noValidate>
          <TextField
            label="新增留言"
            fullWidth
            multiline
            minRows={2}
            disabled={busy}
            value={content}
            error={Boolean(inputError)}
            helperText={inputError || `${content.length} / ${COMMENT_MAX}`}
            onChange={(e) => change(e.target.value)}
            slotProps={{ htmlInput: { maxLength: COMMENT_MAX } }}
          />
          <Button type="submit" variant="contained" loading={busy} sx={{ mt: 1 }}>
            送出留言
          </Button>
        </Box>
      )}

      {deleting && (
        <ConfirmDialog
          title="刪除留言"
          confirmLabel="刪除"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await commentsApi.remove(card.boardId, card.id, deleting.id);
            } finally {
              await reload();
            }
          }}
        >
          確定要刪除 {deleting.authorName} 的這則留言嗎？刪除後無法復原。
        </ConfirmDialog>
      )}
    </Box>
  );
}
