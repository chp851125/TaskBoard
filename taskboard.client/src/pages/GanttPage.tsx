import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { cardsApi } from '../api/cardsApi';
import { delaysApi } from '../api/delaysApi';
import { toIsoDate } from '../components/calendarMonth';
import { CardDrawer } from '../components/card/CardDrawer';
import { EmptyState } from '../components/EmptyState';
import { GanttChart, type GanttRow } from '../components/GanttChart';
import { dateRange } from '../components/ganttScale';
import { GANTT_STATES, type GanttState } from '../components/ganttStates';
import { LoadingState } from '../components/LoadingState';
import { memberName } from '../components/memberName';
import { MilestoneList } from '../components/MilestoneList';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { useBoardId } from '../hooks/useBoardId';
import { useResource } from '../hooks/useResource';
import { useSelectedCard } from '../hooks/useSelectedCard';
import type { BoardDetailDto, CardDto, DelayReportDto } from '../types';
import { NotFoundPage } from './NotFoundPage';
import { PageError } from './PageError';

export function GanttPage() {
  const boardId = useBoardId();
  return boardId === null ? <NotFoundPage /> : <GanttView boardId={boardId} />;
}

/** 有開始日或到期日的卡片排上時間軸；只有一個日期時以單日顯示。依開始日排列。 */
function toRows(board: BoardDetailDto, cards: CardDto[], report: DelayReportDto): GanttRow[] {
  const atRisk = new Set(report.items.filter((i) => i.kind === 'atRisk').map((i) => i.id));
  const doneColumns = new Set(board.columns.filter((c) => c.isDoneColumn).map((c) => c.id));
  return cards
    .flatMap((card) => {
      const start = card.startDate ?? card.dueDate;
      const end = card.dueDate ?? card.startDate;
      if (!start || !end) return [];
      const state: GanttState = doneColumns.has(card.columnId)
        ? 'done'
        : card.isOverdue
          ? 'overdue'
          : atRisk.has(card.id)
            ? 'atRisk'
            : 'open';
      const primary = memberName(board, card.assigneeId) ?? '未指派';
      const others = card.collaboratorIds.length;
      return [{ card, start, end, state, owner: others ? `${primary}＋${others}` : primary }];
    })
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end) || a.card.id - b.card.id);
}

function GanttView({ boardId }: { boardId: number }) {
  const load = useCallback(async () => {
    const [board, cards, report] = await Promise.all([
      boardsApi.get(boardId),
      cardsApi.getAll(boardId),
      delaysApi.get(boardId),
    ]);
    return { board, cards, report };
  }, [boardId]);
  const resource = useResource(load);
  const { data, loading, reload } = resource;
  const selected = useSelectedCard();
  const today = toIsoDate(new Date());

  const rows = data ? toRows(data.board, data.cards, data.report) : [];
  const unscheduled = data?.cards.filter((card) => !card.startDate && !card.dueDate) ?? [];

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
            title={`甘特圖：${data.board.name}`}
            description="長條由開始日到到期日；連線表示前置任務，紅色實線代表前置任務已逾期。點任務可開啟卡片。"
            actions={
              <Button variant="outlined" component={Link} to={`/delays?boardId=${boardId}`}>
                落後分析
              </Button>
            }
          />
          <Box component="ul" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, listStyle: 'none', p: 0 }}>
            {Object.values(GANTT_STATES).map((state) => (
              <Box component="li" key={state.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box aria-hidden sx={{ width: 18, height: 10, borderRadius: '3px', bgcolor: state.color }} />
                <Typography variant="body2">
                  {state.mark} {state.label}
                </Typography>
              </Box>
            ))}
            <Typography component="li" variant="body2" sx={{ color: '#6a1b9a' }}>
              ◆ 里程碑
            </Typography>
          </Box>
          {rows.length === 0 ? (
            <EmptyState>沒有設定日期的卡片。請在卡片上填寫開始日期或到期日。</EmptyState>
          ) : (
            <Paper variant="outlined" sx={{ mb: 2, overflow: 'hidden' }}>
              <GanttChart
                rows={rows}
                milestones={data.report.milestones}
                range={dateRange(
                  [today, ...rows.flatMap((r) => [r.start, r.end]), ...data.report.milestones.map((m) => m.dueDate)],
                  today,
                )}
                today={today}
                onOpenCard={selected.open}
              />
            </Paper>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
            <SectionCard title="里程碑">
              <MilestoneList milestones={data.report.milestones} />
            </SectionCard>
            <SectionCard title={`未排日期（${unscheduled.length}）`}>
              {unscheduled.length === 0 ? (
                <Typography color="text.secondary">所有卡片都有日期。</Typography>
              ) : (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {unscheduled.map((card) => (
                    <Button key={card.id} size="small" variant="outlined" onClick={() => selected.open(card.id)}>
                      {card.title}
                    </Button>
                  ))}
                </Box>
              )}
            </SectionCard>
          </Box>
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
