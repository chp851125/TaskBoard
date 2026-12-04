import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useBoardCards } from '../../hooks/useBoardCards';
import type { BoardDetailDto, CardDto } from '../../types';
import { formatDateTime } from '../formatDate';
import { CARD_FIELD_LABELS, changedFields, describeValue, toDraft, type CardDraft } from './cardDraft';

interface Props {
  board: BoardDetailDto;
  /** 我開始編輯時的內容。 */
  base: CardDraft;
  mine: CardDraft;
  latest: CardDto;
  busy: boolean;
  onReapply: () => void;
  onDiscard: () => void;
}

/** B10：版本衝突時列出差異，讓使用者決定重新套用或放棄。 */
export function ConflictPanel({ board, base, mine, latest, busy, onReapply, onDiscard }: Props) {
  const { cardTitle } = useBoardCards(board.id);
  const theirs = toDraft(latest);
  const myFields = changedFields(base, mine);
  const otherFields = changedFields(base, theirs);
  const onlyTheirs = otherFields.filter((field) => !myFields.includes(field));

  return (
    <Alert severity="warning" sx={{ mb: 2 }}>
      <AlertTitle>卡片已被他人更新</AlertTitle>
      <Typography variant="body2">
        已載入最新版本（第 {latest.version} 版，{formatDateTime(latest.updatedAt)}）。
        {latest.isArchived
          ? '卡片已被封存，無法重新套用修改。'
          : '重新套用只會覆蓋您改過的欄位，其他欄位保留最新內容。'}
      </Typography>
      <Box component="ul" sx={{ pl: 2.5, my: 1, overflowWrap: 'anywhere' }}>
        {myFields.map((field) => (
          <Typography component="li" variant="body2" key={field} sx={{ mb: 0.5 }}>
            <strong>{CARD_FIELD_LABELS[field]}</strong>
            {otherFields.includes(field) && '（雙方都改過）'}
            <br />
            您的修改：{describeValue(mine, field, board, cardTitle)}
            <br />
            最新內容：{describeValue(theirs, field, board, cardTitle)}
          </Typography>
        ))}
      </Box>
      {onlyTheirs.length > 0 && (
        <Typography variant="body2" sx={{ mb: 1 }}>
          他人另外改了：{onlyTheirs.map((field) => CARD_FIELD_LABELS[field]).join('、')}
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {!latest.isArchived && (
          <Button variant="contained" size="small" loading={busy} onClick={onReapply}>
            重新套用我的修改
          </Button>
        )}
        <Button variant="outlined" size="small" color="inherit" disabled={busy} onClick={onDiscard}>
          放棄
        </Button>
      </Box>
    </Alert>
  );
}
