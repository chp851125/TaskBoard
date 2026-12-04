import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { overviewApi } from '../api/overviewApi';
import { useAuth } from '../auth/useAuth';
import {
  addMonths,
  currentMonth,
  formatMonth,
  monthGrid,
  parseMonth,
  toIsoDate,
} from '../components/calendarMonth';
import { cardLink } from '../components/cardLink';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { formatDate } from '../components/formatDate';
import { LoadingState } from '../components/LoadingState';
import { OverviewCardRow } from '../components/OverviewCardRow';
import { PageHeader } from '../components/PageHeader';
import { useResource } from '../hooks/useResource';
import type { OverviewCardDto } from '../types';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const WEEK_COLUMNS = { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' } as const;

/**
 * 依到期日排列的月曆。預設看「我的工作」（主要負責或協作），可切換為「專案」並選看板。
 * 月份、檢視與看板記在查詢參數 ?month=、?view=project、?boardId=。
 */
export function CalendarPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const month = parseMonth(params.get('month')) ?? currentMonth();
  const monthKey = formatMonth(month);
  const project = params.get('view') === 'project';
  const boardId = Number(params.get('boardId')) || null;
  const boards = useResource(boardsApi.getMine);
  const days = useMemo(() => monthGrid(parseMonth(monthKey)!), [monthKey]);
  const load = useCallback(() => overviewApi.getCalendar(days[0], days[days.length - 1]), [days]);
  const { data, error, loading, reload } = useResource(load);
  const today = toIsoDate(new Date());

  const isMine = (card: OverviewCardDto) =>
    card.assigneeId === user?.id || card.collaboratorIds.includes(user?.id ?? 0);
  const cards =
    data?.filter((card) =>
      project ? boardId === null || card.boardId === boardId : isMine(card),
    ) ?? [];
  const inMonth = cards.filter((card) => card.dueDate?.startsWith(monthKey));
  const byDay = new Map<string, OverviewCardDto[]>();
  for (const card of cards) {
    if (card.dueDate) byDay.set(card.dueDate, [...(byDay.get(card.dueDate) ?? []), card]);
  }

  function setParam(name: string, value: string | null) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value === null) next.delete(name);
        else next.set(name, value);
        return next;
      },
      { replace: true },
    );
  }
  const shift = (offset: number) => setParam('month', formatMonth(addMonths(month, offset)));

  return (
    <>
      <PageHeader
        title="行事曆"
        description={
          project ? '依到期日排列專案看板中的卡片。' : '依到期日排列您主要負責或協作的卡片。'
        }
        actions={
          <>
            <ToggleButtonGroup
              exclusive
              size="small"
              color="primary"
              aria-label="行事曆範圍"
              value={project ? 'project' : 'mine'}
              onChange={(_, value: string | null) => {
                if (value) setParam('view', value === 'project' ? 'project' : null);
              }}
            >
              <ToggleButton value="mine">我的工作</ToggleButton>
              <ToggleButton value="project">專案</ToggleButton>
            </ToggleButtonGroup>
            {project && (
              <TextField
                select
                size="small"
                label="看板"
                value={boards.data?.some((b) => b.id === boardId) ? String(boardId) : ''}
                onChange={(e) => setParam('boardId', e.target.value || null)}
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="">全部看板</MenuItem>
                {boards.data?.map((board) => (
                  <MenuItem key={board.id} value={String(board.id)}>
                    {board.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <Button variant="outlined" onClick={() => shift(-1)}>
              上個月
            </Button>
            <Button variant="outlined" onClick={() => setParam('month', null)}>
              本月
            </Button>
            <Button variant="outlined" onClick={() => shift(1)}>
              下個月
            </Button>
          </>
        }
      />
      <ErrorAlert message={error} onRetry={() => void reload()} />
      <ErrorAlert message={boards.error} onRetry={() => void boards.reload()} />
      <Box aria-live="polite" sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
        <Typography variant="h6" component="h2">
          {month.year} 年 {month.month} 月
        </Typography>
        {data && <Typography color="text.secondary">{inMonth.length} 張卡片到期</Typography>}
      </Box>
      {loading && <LoadingState />}
      {data && (
        <>
          <Paper variant="outlined" sx={{ display: { xs: 'none', sm: 'block' }, overflow: 'hidden' }}>
            <Box sx={{ ...WEEK_COLUMNS, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
              {WEEKDAYS.map((name) => (
                <Typography
                  key={name}
                  variant="body2"
                  sx={{ p: 1, textAlign: 'center', fontWeight: 700 }}
                >
                  {name}
                </Typography>
              ))}
            </Box>
            <Box sx={{ ...WEEK_COLUMNS, gap: '1px', bgcolor: 'divider' }}>
              {days.map((day) => (
                <DayCell
                  key={day}
                  day={day}
                  inMonth={day.startsWith(monthKey)}
                  isToday={day === today}
                  cards={byDay.get(day) ?? []}
                />
              ))}
            </Box>
          </Paper>
          {/* 手機寬度：改為清單。 */}
          <Box sx={{ display: { sm: 'none' } }}>
            {inMonth.length === 0 ? (
              <EmptyState>這個月沒有到期的卡片。</EmptyState>
            ) : (
              <Box
                component="ul"
                sx={{
                  listStyle: 'none',
                  m: 0,
                  p: 0,
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr)',
                  gap: 1,
                }}
              >
                {inMonth.map((card) => (
                  <OverviewCardRow key={card.id} card={card} />
                ))}
              </Box>
            )}
          </Box>
        </>
      )}
    </>
  );
}

interface DayProps {
  day: string;
  inMonth: boolean;
  isToday: boolean;
  cards: OverviewCardDto[];
}

function DayCell({ day, inMonth, isToday, cards }: DayProps) {
  return (
    <Box
      sx={{
        minHeight: 112,
        minWidth: 0,
        p: 0.75,
        bgcolor: inMonth ? 'background.paper' : 'grey.100',
        ...(isToday && { boxShadow: 'inset 0 0 0 2px #3949ab' }),
      }}
    >
      <Typography
        variant="body2"
        color={inMonth ? 'text.primary' : 'text.secondary'}
        sx={{ fontWeight: isToday ? 700 : 400, mb: 0.5 }}
      >
        {Number(day.slice(8))}
        {isToday && '・今天'}
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}>
        {cards.map((card) => (
          <CalendarEntry key={card.id} card={card} />
        ))}
      </Box>
    </Box>
  );
}

const ENTRY_TONES = {
  overdue: { bgcolor: '#fdecea', borderColor: 'error.main' },
  done: { bgcolor: '#e8f5e9', borderColor: 'success.main' },
  open: { bgcolor: '#e8eaf6', borderColor: 'primary.main' },
} as const;

function CalendarEntry({ card }: { card: OverviewCardDto }) {
  const tone = card.isOverdue ? 'overdue' : card.isDone ? 'done' : 'open';
  const state = { overdue: '・逾期', done: '・已完成', open: '' }[tone];
  const people = [card.assigneeName ?? '未指派', ...card.collaboratorNames].join('、');
  const summary = `${card.title}（${card.boardName}・${people}・到期 ${formatDate(card.dueDate!)}${state}）`;
  return (
    <Box component="li" sx={{ minWidth: 0 }}>
      <ButtonBase
        component={Link}
        to={cardLink(card)}
        title={summary}
        aria-label={summary}
        sx={{
          ...ENTRY_TONES[tone],
          width: '100%',
          display: 'block',
          textAlign: 'left',
          borderLeft: '3px solid',
          borderLeftColor: ENTRY_TONES[tone].borderColor,
          borderRadius: 0.5,
          px: 0.75,
          py: 0.25,
          '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
        }}
      >
        <Typography variant="caption" noWrap sx={{ display: 'block', fontWeight: 600 }}>
          {card.isDone && '✓ '}
          {card.isOverdue && '⚠ '}
          {card.title}
        </Typography>
        <Typography variant="caption" noWrap color="text.secondary" sx={{ display: 'block' }}>
          {card.boardName}
        </Typography>
      </ButtonBase>
    </Box>
  );
}
