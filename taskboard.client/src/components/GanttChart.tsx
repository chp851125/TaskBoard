import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useEffect, useRef } from 'react';
import type { CardDto, MilestoneProgressDto } from '../types';
import { MILESTONE_STATUS_LABELS } from './delayLabels';
import { formatDate } from './formatDate';
import { DAY_WIDTH, ROW_HEIGHT, dateOfDay, dayNumber, type Range } from './ganttScale';
import { GANTT_STATES, type GanttState } from './ganttStates';

export interface GanttRow {
  card: CardDto;
  /** 起訖日（含兩端）。 */
  start: string;
  end: string;
  state: GanttState;
  owner: string;
}

interface Props {
  rows: GanttRow[];
  milestones: MilestoneProgressDto[];
  range: Range;
  today: string;
  onOpenCard: (cardId: number) => void;
}

const HEADER_HEIGHT = 52;
const BAR_HEIGHT = 18;
const NAME_WIDTH = { xs: 140, sm: 260 };
const LINE = '#dfe3ec';

/** 甘特圖：左側任務名稱固定，右側時間軸可橫向捲動。連線表示前置任務關係。 */
export function GanttChart({ rows, milestones, range, today, onOpenCard }: Props) {
  const width = range.days * DAY_WIDTH;
  const height = rows.length * ROW_HEIGHT;
  const x = (date: string) => (dayNumber(date) - range.first) * DAY_WIDTH;
  const days = Array.from({ length: range.days }, (_, i) => dateOfDay(range.first + i));
  const todayX = x(today) + DAY_WIDTH / 2;
  const rowOf = new Map(rows.map((row, index) => [row.card.id, index]));

  // 開啟時把「今天」捲到看得見的位置。
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = Math.max(0, todayX - 200);
  }, [todayX]);

  const links = rows.flatMap((row, index) =>
    row.card.predecessorIds.flatMap((id) => {
      const from = rowOf.get(id);
      if (from === undefined) return [];
      const source = rows[from];
      const startX = x(source.end) + DAY_WIDTH;
      const startY = from * ROW_HEIGHT + ROW_HEIGHT / 2;
      const endX = x(row.start);
      const endY = index * ROW_HEIGHT + ROW_HEIGHT / 2;
      // 先往右一小段，走兩列之間的空隙，再從左側進入後續任務。
      const gapY = endY + (from < index ? -ROW_HEIGHT / 2 : ROW_HEIGHT / 2);
      return [
        {
          key: `${id}-${row.card.id}`,
          late: source.state === 'overdue',
          path: `M${startX},${startY} h6 V${gapY} H${endX - 8} V${endY} h6`,
        },
      ];
    }),
  );

  return (
    <Box ref={scroller} sx={{ overflowX: 'auto' }} role="region" aria-label="甘特圖" tabIndex={0}>
      <Box sx={{ display: 'flex', width: 'max-content', minWidth: '100%' }}>
        <Box
          sx={{
            position: 'sticky',
            left: 0,
            zIndex: 2,
            width: NAME_WIDTH,
            flexShrink: 0,
            bgcolor: 'background.paper',
            borderRight: `1px solid ${LINE}`,
          }}
        >
          <Box sx={{ height: HEADER_HEIGHT, borderBottom: `1px solid ${LINE}`, p: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              任務
            </Typography>
          </Box>
          {rows.map((row) => (
            <ButtonBase
              key={row.card.id}
              onClick={() => onOpenCard(row.card.id)}
              sx={{
                display: 'block',
                width: '100%',
                height: ROW_HEIGHT,
                px: 1,
                textAlign: 'left',
                borderBottom: `1px solid ${LINE}`,
                '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
              }}
            >
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {GANTT_STATES[row.state].mark} {row.card.title}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                {row.owner}
                {row.state !== 'open' && `・${GANTT_STATES[row.state].label}`}
              </Typography>
            </ButtonBase>
          ))}
        </Box>

        <Box sx={{ width, flexShrink: 0 }}>
          <Box
            aria-hidden
            sx={{ position: 'relative', height: HEADER_HEIGHT, borderBottom: `1px solid ${LINE}` }}
          >
            {days.map((day, i) => (
              <Box
                key={day}
                sx={{ position: 'absolute', left: i * DAY_WIDTH, width: DAY_WIDTH, top: 4 }}
              >
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ display: 'block', height: 18, overflow: 'visible', fontWeight: 700 }}
                >
                  {(i === 0 || day.endsWith('-01')) &&
                    `${Number(day.slice(0, 4))}/${Number(day.slice(5, 7))}`}
                </Typography>
                <Typography
                  variant="caption"
                  color={day === today ? 'primary' : 'text.secondary'}
                  sx={{ display: 'block', textAlign: 'center', fontWeight: day === today ? 700 : 400 }}
                >
                  {Number(day.slice(8))}
                </Typography>
              </Box>
            ))}
          </Box>

          <Box sx={{ position: 'relative', height }}>
            <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }} aria-hidden>
              {days.map((day, i) => {
                const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
                return (
                  (weekday === 0 || weekday === 6) && (
                    <rect key={day} x={i * DAY_WIDTH} width={DAY_WIDTH} height={height} fill="#f3f4f8" />
                  )
                );
              })}
              {rows.map((row, i) => (
                <line
                  key={row.card.id}
                  x1={0}
                  x2={width}
                  y1={(i + 1) * ROW_HEIGHT - 0.5}
                  y2={(i + 1) * ROW_HEIGHT - 0.5}
                  stroke={LINE}
                />
              ))}
              <line x1={todayX} x2={todayX} y1={0} y2={height} stroke="#3949ab" strokeWidth={2} />
              {links.map((link) => (
                <g key={link.key} stroke={link.late ? '#d32f2f' : '#8a90a2'} fill="none">
                  <path d={link.path} strokeWidth={1.5} strokeDasharray={link.late ? undefined : '4 3'} />
                </g>
              ))}
              {milestones.map((m) => (
                <line
                  key={m.id}
                  x1={x(m.dueDate) + DAY_WIDTH}
                  x2={x(m.dueDate) + DAY_WIDTH}
                  y1={0}
                  y2={height}
                  stroke="#6a1b9a"
                  strokeWidth={2}
                  strokeDasharray="2 4"
                />
              ))}
            </svg>
            {rows.map((row, i) => {
              const state = GANTT_STATES[row.state];
              const top = i * ROW_HEIGHT + (ROW_HEIGHT - BAR_HEIGHT) / 2;
              const left = x(row.start);
              const barWidth = x(row.end) + DAY_WIDTH - left;
              const summary = `${row.card.title}・${row.owner}・${formatDate(row.start)}～${formatDate(row.end)}・${state.label}`;
              return (
                <Box key={row.card.id}>
                  {/* 逾期：從到期日延伸到今天的斜線區段。 */}
                  {row.state === 'overdue' && (
                    <Box
                      aria-hidden
                      sx={{
                        position: 'absolute',
                        top: top + 4,
                        left: left + barWidth,
                        width: Math.max(0, x(today) + DAY_WIDTH - left - barWidth),
                        height: BAR_HEIGHT - 8,
                        background: `repeating-linear-gradient(45deg, ${state.color} 0 3px, transparent 3px 6px)`,
                      }}
                    />
                  )}
                  <Tooltip title={summary} arrow>
                    <ButtonBase
                      aria-label={summary}
                      onClick={() => onOpenCard(row.card.id)}
                      sx={{
                        position: 'absolute',
                        top,
                        left: left + 1,
                        width: barWidth - 2,
                        height: BAR_HEIGHT,
                        borderRadius: '4px',
                        bgcolor: state.color,
                        '&.Mui-focusVisible': { outline: '2px solid #000', outlineOffset: 1 },
                      }}
                    />
                  </Tooltip>
                </Box>
              );
            })}
          </Box>
          {milestones.length > 0 && (
            <Box sx={{ position: 'relative', height: 28 }}>
              {milestones.map((m) => (
                <Tooltip
                  key={m.id}
                  arrow
                  title={`里程碑「${m.name}」・${formatDate(m.dueDate)}・${MILESTONE_STATUS_LABELS[m.status]}`}
                >
                  <Typography
                    variant="caption"
                    tabIndex={0}
                    noWrap
                    sx={{
                      position: 'absolute',
                      top: 4,
                      left: x(m.dueDate) + DAY_WIDTH - 6,
                      maxWidth: 160,
                      color: '#6a1b9a',
                      fontWeight: 700,
                    }}
                  >
                    ◆ {m.name}
                  </Typography>
                </Tooltip>
              ))}
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
