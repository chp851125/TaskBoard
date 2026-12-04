import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import MuiLink from '@mui/material/Link';
import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { delaysApi } from '../api/delaysApi';
import { cardLink } from '../components/cardLink';
import { DELAY_KIND_COLORS, DELAY_KIND_LABELS } from '../components/delayLabels';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { formatDate } from '../components/formatDate';
import { LoadingState } from '../components/LoadingState';
import { MilestoneList } from '../components/MilestoneList';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { UserAvatar } from '../components/UserAvatar';
import { useResource } from '../hooks/useResource';
import type { CardRefDto, DelayItemDto, DelayReportDto, PersonLoadDto } from '../types';
import { PageError } from './PageError';

/** 落後分析（B13）：誰手上落後最多、哪些是延遲源頭、影響到哪些後續任務。看板記在 ?boardId=。 */
export function DelayReportPage() {
  const [params, setParams] = useSearchParams();
  const boardId = Number(params.get('boardId')) || undefined;
  const boards = useResource(boardsApi.getMine);
  const load = useCallback(() => delaysApi.get(boardId), [boardId]);
  const resource = useResource(load);
  const { data, loading } = resource;

  return (
    <>
      <PageHeader
        title="落後分析"
        description="找出落後的工作、是否集中在同一人，以及是否由前面的延遲造成。"
        actions={
          <TextField
            select
            size="small"
            label="看板"
            value={boards.data?.some((b) => b.id === boardId) ? String(boardId) : ''}
            onChange={(e) =>
              setParams(e.target.value ? { boardId: e.target.value } : {}, { replace: true })
            }
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">全部看板</MenuItem>
            {boards.data?.map((board) => (
              <MenuItem key={board.id} value={String(board.id)}>
                {board.name}
              </MenuItem>
            ))}
          </TextField>
        }
      />
      <ErrorAlert message={boards.error} onRetry={() => void boards.reload()} />
      <PageError resource={resource} />
      {loading && <LoadingState />}
      {data && <Report report={data} allBoards={boardId === undefined} />}
    </>
  );
}

function Report({ report, allBoards }: { report: DelayReportDto; allBoards: boolean }) {
  const roots = report.items
    .filter((item) => item.affectedCount > 0 && item.kind === 'rootDelay')
    .sort((a, b) => b.affectedCount - a.affectedCount || b.lateDays - a.lateDays);
  const stats = [
    { label: '未完成', value: report.openCount },
    { label: '已逾期', value: report.overdueCount, alert: true },
    { label: '延遲源頭', value: report.rootDelayCount, alert: true },
    { label: '被前置拖累', value: report.cascadeDelayCount, alert: true },
    { label: '有延遲風險', value: report.atRiskCount },
    { label: '逾期後才完成', value: report.lateDoneCount },
  ];

  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Box
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}
      >
        {stats.map((stat) => (
          <Paper key={stat.label} variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {stat.label}
            </Typography>
            <Typography
              variant="h4"
              component="p"
              color={stat.alert && stat.value > 0 ? 'error' : 'text.primary'}
              sx={{ fontWeight: 700 }}
            >
              {stat.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      <SectionCard title="依主要負責人">
        <People people={report.people} overdueTotal={report.overdueCount} />
      </SectionCard>

      <SectionCard title="延遲源頭與影響範圍">
        {roots.length === 0 ? (
          <Typography color="text.secondary">目前沒有因單一任務延遲而牽動後續工作的情況。</Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5 }}>
            {roots.map((root) => (
              <Chain key={root.id} root={root} items={report.items} />
            ))}
          </Box>
        )}
      </SectionCard>

      <SectionCard title={`落後與風險清單（${report.items.length}）`}>
        {report.items.length === 0 ? (
          <EmptyState>沒有落後或有風險的任務。</EmptyState>
        ) : (
          <Items items={report.items} allBoards={allBoards} />
        )}
      </SectionCard>

      <SectionCard title="里程碑">
        <MilestoneList milestones={report.milestones} showBoard={allBoards} />
      </SectionCard>
    </Box>
  );
}

function People({ people, overdueTotal }: { people: PersonLoadDto[]; overdueTotal: number }) {
  if (people.length === 0) return <Typography color="text.secondary">沒有進行中的工作。</Typography>;
  const maxOverdue = Math.max(1, ...people.map((p) => p.overdueCount));
  const assigned = people.filter((p) => p.assigneeId !== null && p.overdueCount > 0);
  const most = Math.max(0, ...assigned.map((p) => p.overdueCount));
  const top = assigned.filter((p) => p.overdueCount === most);

  return (
    <>
      <Typography sx={{ mb: 1.5 }}>
        {top.length === 0
          ? '目前沒有指派到個人的逾期工作。'
          : `逾期最多的是${top.map((p) => p.assigneeName).join('、')}：${top.length > 1 ? '各 ' : ''}${most} 張（全部逾期共 ${overdueTotal} 張）。`}
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="依主要負責人彙總">
          <TableHead>
            <TableRow>
              <TableCell>主要負責人</TableCell>
              <TableCell sx={{ minWidth: 160 }}>已逾期</TableCell>
              <TableCell align="right">未完成</TableCell>
              <TableCell align="right">延遲源頭</TableCell>
              <TableCell align="right">被前置拖累</TableCell>
              <TableCell align="right">有風險</TableCell>
              <TableCell align="right">累計逾期天數</TableCell>
              <TableCell align="right">逾期後完成</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {people.map((p) => (
              <TableRow key={p.assigneeId ?? 'none'} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <UserAvatar name={p.assigneeName} size={24} />
                    {p.assigneeName ?? '未指派'}
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ flexGrow: 1 }} aria-hidden>
                      <Box
                        sx={{
                          width: `${(p.overdueCount / maxOverdue) * 100}%`,
                          height: 10,
                          bgcolor: 'error.main',
                          borderRadius: '0 4px 4px 0',
                        }}
                      />
                    </Box>
                    <Typography variant="body2" sx={{ minWidth: 16, textAlign: 'right' }}>
                      {p.overdueCount}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell align="right">{p.openCount}</TableCell>
                <TableCell align="right">{p.rootDelayCount}</TableCell>
                <TableCell align="right">{p.cascadeDelayCount}</TableCell>
                <TableCell align="right">{p.atRiskCount}</TableCell>
                <TableCell align="right">{p.totalLateDays}</TableCell>
                <TableCell align="right">{p.lateDoneCount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}

function CardName({ card }: { card: Pick<CardRefDto, 'id' | 'boardId' | 'title'> }) {
  return (
    <MuiLink component={Link} to={cardLink(card)} sx={{ fontWeight: 600 }}>
      {card.title}
    </MuiLink>
  );
}

/** 一個延遲源頭與排在它之後、受牽動的任務。 */
function Chain({ root, items }: { root: DelayItemDto; items: DelayItemDto[] }) {
  const affected = items.filter(
    (item) => item.kind !== 'scheduleConflict' && item.causes.some((c) => c.id === root.id),
  );
  return (
    <Box component="li" sx={{ borderLeft: 4, borderColor: 'error.main', pl: 1.5 }}>
      <Typography>
        <CardName card={root} />
        ・{root.assigneeName ?? '未指派'}・逾期 {root.lateDays} 天・牽動 {root.affectedCount} 張後續任務
      </Typography>
      <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
        {affected.map((item) => (
          <Typography component="li" variant="body2" key={item.id}>
            <CardName card={item} />
            ・{item.assigneeName ?? '未指派'}・
            {item.lateDays > 0 ? `已逾期 ${item.lateDays} 天` : DELAY_KIND_LABELS[item.kind]}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

function Items({ items, allBoards }: { items: DelayItemDto[]; allBoards: boolean }) {
  return (
    <TableContainer>
      <Table size="small" aria-label="落後與風險清單">
        <TableHead>
          <TableRow>
            <TableCell>狀況</TableCell>
            <TableCell sx={{ minWidth: 180 }}>任務</TableCell>
            <TableCell>主要負責人</TableCell>
            <TableCell>到期日</TableCell>
            <TableCell align="right">逾期天數</TableCell>
            <TableCell sx={{ minWidth: 220 }}>原因（前置任務）</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id} hover>
              <TableCell>
                <Chip
                  size="small"
                  color={DELAY_KIND_COLORS[item.kind]}
                  variant={item.kind === 'cascadeDelay' ? 'outlined' : 'filled'}
                  label={DELAY_KIND_LABELS[item.kind]}
                />
              </TableCell>
              <TableCell>
                <CardName card={item} />
                <Typography variant="body2" color="text.secondary">
                  {allBoards && `${item.boardName}・`}
                  {item.columnName}
                </Typography>
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{item.assigneeName ?? '未指派'}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {item.dueDate ? formatDate(item.dueDate) : '無'}
              </TableCell>
              <TableCell align="right">{item.lateDays || '—'}</TableCell>
              <TableCell>
                {item.causes.length === 0
                  ? '本身延遲'
                  : item.causes.map((cause) => (
                      <Typography key={cause.id} variant="body2">
                        <CardName card={cause} />（{cause.assigneeName ?? '未指派'}
                        {cause.lateDays > 0 && `，逾期 ${cause.lateDays} 天`}）
                      </Typography>
                    ))}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
