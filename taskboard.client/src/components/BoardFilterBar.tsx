import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useEffect, useState } from 'react';
import type { useCardFilter } from '../hooks/useCardFilter';
import type { BoardDetailDto, CardPriority } from '../types';
import { CARD_PRIORITIES, KEYWORD_MAX, PRIORITY_LABELS } from './boardConstants';

const KEYWORD_DELAY_MS = 300;
const SELECT_SLOTS = { select: { displayEmpty: true }, inputLabel: { shrink: true } };

type Props = ReturnType<typeof useCardFilter> & { board: BoardDetailDto };

/** 看板篩選列。手機寬度時收在「篩選」按鈕裡。 */
export function BoardFilterBar({ board, filter, activeCount, update, clear }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { assigneeId, labelId } = filter;
  // 網址帶了已不存在的成員或標籤時，仍要能顯示目前的值。
  const unknownAssignee =
    assigneeId !== undefined && !board.members.some((m) => m.userId === assigneeId);
  const unknownLabel = labelId !== undefined && !board.labels.some((l) => l.id === labelId);

  return (
    <Box component="section" aria-label="卡片篩選" sx={{ mb: 2 }}>
      <Button
        variant="outlined"
        size="small"
        aria-expanded={expanded}
        aria-controls="board-filters"
        onClick={() => setExpanded((value) => !value)}
        sx={{ display: { sm: 'none' } }}
      >
        {expanded ? '收合篩選' : '篩選'}
        {activeCount > 0 && `（${activeCount}）`}
      </Button>
      <Box
        id="board-filters"
        sx={{
          display: { xs: expanded ? 'grid' : 'none', sm: 'flex' },
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          mt: { xs: 2, sm: 0 },
          '& .MuiTextField-root': { minWidth: { sm: 150 } },
        }}
      >
        <KeywordField value={filter.keyword ?? ''} onCommit={(keyword) => update({ keyword })} />
        <TextField
          select
          size="small"
          label="指派人"
          value={assigneeId === undefined ? '' : String(assigneeId)}
          onChange={(e) =>
            update({ assigneeId: e.target.value ? Number(e.target.value) : undefined })
          }
          slotProps={SELECT_SLOTS}
        >
          <MenuItem value="">全部</MenuItem>
          {unknownAssignee && <MenuItem value={String(assigneeId)}>（非看板成員）</MenuItem>}
          {board.members.map((member) => (
            <MenuItem key={member.userId} value={String(member.userId)}>
              {member.displayName}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="標籤"
          value={labelId === undefined ? '' : String(labelId)}
          onChange={(e) => update({ labelId: e.target.value ? Number(e.target.value) : undefined })}
          slotProps={SELECT_SLOTS}
        >
          <MenuItem value="">全部</MenuItem>
          {unknownLabel && <MenuItem value={String(labelId)}>（找不到的標籤）</MenuItem>}
          {board.labels.map((label) => (
            <MenuItem key={label.id} value={String(label.id)}>
              {label.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="優先級"
          value={filter.priority ?? ''}
          onChange={(e) =>
            update({ priority: (e.target.value || undefined) as CardPriority | undefined })
          }
          slotProps={SELECT_SLOTS}
        >
          <MenuItem value="">全部</MenuItem>
          {CARD_PRIORITIES.map((priority) => (
            <MenuItem key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </MenuItem>
          ))}
        </TextField>
        <FormControlLabel
          label="只看逾期"
          control={
            <Checkbox
              checked={filter.isOverdue ?? false}
              onChange={(e) => update({ isOverdue: e.target.checked || undefined })}
            />
          }
        />
        <Button disabled={activeCount === 0} onClick={clear}>
          清除篩選
        </Button>
      </Box>
    </Box>
  );
}

interface KeywordProps {
  /** 網址上的關鍵字。 */
  value: string;
  onCommit: (keyword: string) => void;
}

/** 停止輸入一小段時間後才套用；中文輸入法組字中不套用。 */
function KeywordField({ value, onCommit }: KeywordProps) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const [composing, setComposing] = useState(false);

  // 網址從外部改變（清除篩選、上一頁）時，輸入框跟著更新。
  if (value !== seen) {
    setSeen(value);
    if (value !== text.trim()) setText(value);
  }

  useEffect(() => {
    if (composing || text.trim() === value) return;
    const timer = setTimeout(() => onCommit(text.trim()), KEYWORD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, value, composing, onCommit]);

  return (
    <TextField
      type="search"
      size="small"
      label="關鍵字"
      placeholder="標題或描述"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onCompositionStart={() => setComposing(true)}
      onCompositionEnd={() => setComposing(false)}
      slotProps={{ htmlInput: { maxLength: KEYWORD_MAX }, inputLabel: { shrink: true } }}
    />
  );
}
