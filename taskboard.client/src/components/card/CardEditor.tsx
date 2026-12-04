import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { ApiError } from '../../api/ApiError';
import { cardsApi } from '../../api/cardsApi';
import { canEditCards } from '../../auth/boardPermissions';
import { useAction } from '../../hooks/useAction';
import type { BoardDetailDto, CardDto } from '../../types';
import { ErrorAlert } from '../ErrorAlert';
import { formatDateTime } from '../formatDate';
import { CardDetailView } from './CardDetailView';
import { CardFields } from './CardFields';
import {
  changedFields,
  rebaseDraft,
  toCardFieldErrors,
  toDraft,
  toUpdateRequest,
  validateDraft,
  type CardDraft,
  type CardFieldErrors,
  type IncompleteDates,
} from './cardDraft';
import { ConflictPanel } from './ConflictPanel';

export interface EditorStatus {
  dirty: boolean;
  busy: boolean;
}

interface Props {
  board: BoardDetailDto;
  /** 開啟面板時取得的卡片。 */
  initialCard: CardDto;
  /** 卡片或看板資料可能已改變，請外層重抓看板。 */
  onChanged: () => Promise<void>;
  onCardChange: (card: CardDto) => void;
  onStatusChange: (status: EditorStatus) => void;
}

/** 卡片內容的檢視與編輯，含樂觀鎖衝突處理（B10）與封存 / 還原（B7）。 */
export function CardEditor({ board, initialCard, onChanged, onCardChange, onStatusChange }: Props) {
  // card 是目前表單所依據的版本；送出時帶它的 version。
  const [card, setCard] = useState(initialCard);
  const [draft, setDraft] = useState(() => toDraft(initialCard));
  const [conflict, setConflict] = useState<CardDto | null>(null);
  const [localErrors, setLocalErrors] = useState<CardFieldErrors>({});
  const [incomplete, setIncomplete] = useState<IncompleteDates>({});
  const [pending, setPending] = useState<'save' | 'archive'>('save');
  const [saved, setSaved] = useState(false);
  // 換版本時重建欄位，清掉日期欄位中打到一半的內容。
  const [formKey, setFormKey] = useState(0);
  const { busy, error, fieldErrors, run, clearError } = useAction();

  const editable = canEditCards(board.myRole) && !card.isArchived;
  const dirty =
    Boolean(incomplete.startDate || incomplete.dueDate) ||
    changedFields(toDraft(card), draft).length > 0;
  const locked = busy || conflict !== null;

  useEffect(() => onStatusChange({ dirty, busy }), [dirty, busy, onStatusChange]);

  // 儲存鈕在表單底部，衝突與錯誤訊息在頂部：出現時捲到看得見的位置。
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (conflict || error) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [conflict, error]);

  /** 以伺服器的卡片取代表單內容。 */
  function accept(next: CardDto) {
    setCard(next);
    setDraft(toDraft(next));
    setConflict(null);
    setLocalErrors({});
    setIncomplete({});
    setFormKey((key) => key + 1);
    onCardChange(next);
  }

  async function save(content: CardDraft, version: number) {
    setPending('save');
    setSaved(false);
    await run(async () => {
      try {
        accept(await cardsApi.update(board.id, card.id, toUpdateRequest(content, version)));
        setSaved(true);
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409 && e.latest)) throw e;
        const latest = e.latest as CardDto;
        setConflict(latest);
        // 留言區立即跟著最新的封存狀態（B7）。
        onCardChange(latest);
      }
      // 衝突時成員與標籤也可能變了，一併重抓。
      await onChanged();
    });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editable || locked || !dirty) return;
    const errors = validateDraft(draft, incomplete);
    setLocalErrors(errors);
    if (Object.keys(errors).length === 0) void save(draft, card.version);
  }

  function reapply(latest: CardDto) {
    // 若儲存再次衝突，以這次的最新版本為新的比對基準。
    const merged = rebaseDraft(toDraft(card), draft, toDraft(latest));
    setCard(latest);
    setDraft(merged);
    setConflict(null);
    onCardChange(latest);
    void save(merged, latest.version);
  }

  async function toggleArchive() {
    setPending('archive');
    setSaved(false);
    await run(async () => {
      const action = card.isArchived ? cardsApi.restore : cardsApi.archive;
      try {
        accept(await action(board.id, card.id));
      } catch (e) {
        // 例如他人已先封存 / 還原：更新成目前狀態後仍顯示原因。
        accept(await cardsApi.get(board.id, card.id));
        throw e;
      } finally {
        await onChanged();
      }
    });
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      {card.isArchived && (
        <Alert severity="info" sx={{ mb: 2 }}>
          此卡片已封存，不可編輯或留言。
        </Alert>
      )}
      {!canEditCards(board.myRole) && (
        <Alert severity="info" sx={{ mb: 2 }}>
          您是此看板的檢視者，只能查看。
        </Alert>
      )}
      <Box ref={feedback}>
        {conflict && (
          <ConflictPanel
            board={board}
            base={toDraft(card)}
            mine={draft}
            latest={conflict}
            busy={busy}
            onReapply={() => reapply(conflict)}
            onDiscard={() => {
              clearError();
              accept(conflict);
            }}
          />
        )}
        <ErrorAlert message={error} onClose={clearError} />
        {saved && !dirty && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSaved(false)}>
            已儲存。
          </Alert>
        )}
      </Box>

      {editable ? (
        <Stack key={formKey} spacing={2} sx={{ pt: 1 }}>
          <CardFields
            board={board}
            cardId={card.id}
            draft={draft}
            errors={{ ...toCardFieldErrors(fieldErrors), ...localErrors }}
            disabled={!editable || locked}
            onChange={(changes) => {
              setDraft((previous) => ({ ...previous, ...changes }));
              setLocalErrors({});
              setSaved(false);
            }}
            onDateIncomplete={(field, value) => setIncomplete((p) => ({ ...p, [field]: value }))}
          />
        </Stack>
      ) : (
        <CardDetailView board={board} card={card} />
      )}

      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        第 {card.version} 版・更新於 {formatDateTime(card.updatedAt)}
      </Typography>

      {canEditCards(board.myRole) && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>
          {!card.isArchived && (
            <>
              <Button
                type="submit"
                variant="contained"
                loading={busy && pending === 'save'}
                disabled={locked || !dirty}
              >
                儲存
              </Button>
              <Button disabled={locked || !dirty} onClick={() => accept(card)}>
                復原修改
              </Button>
            </>
          )}
          <Box sx={{ flexGrow: 1 }} />
          <Button
            variant="outlined"
            color={card.isArchived ? 'primary' : 'warning'}
            loading={busy && pending === 'archive'}
            disabled={locked || dirty}
            onClick={() => void toggleArchive()}
          >
            {card.isArchived ? '還原卡片' : '封存卡片'}
          </Button>
          {dirty && !card.isArchived && (
            <Typography variant="body2" color="text.secondary" sx={{ width: '100%' }}>
              有未儲存的修改，請先儲存或復原才能封存。
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
}
