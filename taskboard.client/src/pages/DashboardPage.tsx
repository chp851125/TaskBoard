import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import { overviewApi } from '../api/overviewApi';
import { useAuth } from '../auth/useAuth';
import { describeActivity } from '../components/activityText';
import { BOARD_ROLE_LABELS, PRIORITY_LABELS } from '../components/boardConstants';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { formatDateTime } from '../components/formatDate';
import { LoadingState } from '../components/LoadingState';
import { OverviewCardRow } from '../components/OverviewCardRow';
import { PageHeader } from '../components/PageHeader';
import { ProgressMeter } from '../components/ProgressMeter';
import { SectionCard } from '../components/SectionCard';
import { UserAvatar } from '../components/UserAvatar';
import { useResource } from '../hooks/useResource';
import type { DashboardActivityDto, DashboardDto, OverviewCardDto } from '../types';

const TWO_COLUMNS = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
  alignItems: 'start',
  mb: 2,
} as const;

const PLAIN_LIST = {
  listStyle: 'none',
  m: 0,
  p: 0,
  display: 'grid',
  // 欄寬可小於內容，長文字才會在窄畫面截斷。
  gridTemplateColumns: 'minmax(0, 1fr)',
} as const;

export function DashboardPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useResource(overviewApi.getDashboard);

  return (
    <>
      <PageHeader title="總覽" description={`${user?.displayName ?? ''}可查看的看板彙總`} />
      <ErrorAlert message={error} onRetry={() => void reload()} />
      {loading && <LoadingState />}
      {data &&
        (data.boards.length === 0 ? (
          <EmptyState>
            您目前沒有加入任何看板。
            <Button component={Link} to="/">
              前往我的看板
            </Button>
          </EmptyState>
        ) : (
          <DashboardContent data={data} />
        ))}
    </>
  );
}

function DashboardContent({ data }: { data: DashboardDto }) {
  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
          mb: 2,
        }}
      >
        <StatTile label="未完成卡片" value={data.openCount} color="primary.main" />
        <StatTile label="逾期" value={data.overdueCount} color="error.main" />
        <StatTile label="7 天內到期" value={data.dueSoonCount} color="warning.main" />
        <StatTile label="近 7 天完成" value={data.completedRecentCount} color="success.main" />
      </Box>

      <Box sx={TWO_COLUMNS}>
        <SectionCard title={`我負責或協作（${data.myCards.length}）`}>
          <CardRows cards={data.myCards} empty="目前沒有指派給您的未完成卡片。" />
        </SectionCard>
        <SectionCard
          title="即將到期與逾期"
          action={
            <Button size="small" component={Link} to="/calendar">
              看行事曆
            </Button>
          }
        >
          <CardRows cards={data.attentionCards} empty="7 天內沒有要到期的卡片。" />
        </SectionCard>
      </Box>

      <Box sx={TWO_COLUMNS}>
        <SectionCard title="看板進度">
          <Box component="ul" sx={{ ...PLAIN_LIST, gap: 2 }}>
            {data.boards.map((board) => (
              <Box component="li" key={board.boardId}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                  <Button component={Link} to={`/boards/${board.boardId}`} sx={{ p: 0, minWidth: 0 }}>
                    {board.name}
                  </Button>
                  <Chip size="small" variant="outlined" label={BOARD_ROLE_LABELS[board.myRole]} />
                  {board.overdueCount > 0 && (
                    <Chip size="small" color="error" label={`逾期 ${board.overdueCount}`} />
                  )}
                </Box>
                <ProgressMeter
                  done={board.doneCount}
                  total={board.totalCount}
                  label={`${board.name} 完成進度`}
                />
              </Box>
            ))}
          </Box>
        </SectionCard>
        <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
          <SectionCard title="未完成卡片的優先級分布">
            <PriorityBars data={data} />
          </SectionCard>
          <SectionCard title="最近活動">
            <RecentActivities items={data.recentActivities} />
          </SectionCard>
        </Box>
      </Box>
    </>
  );
}

function StatTile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, borderTop: 4, borderTopColor: color }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" component="p" sx={{ fontWeight: 700 }}>
        {value}
      </Typography>
    </Paper>
  );
}

function CardRows({ cards, empty }: { cards: OverviewCardDto[]; empty: string }) {
  if (cards.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        {empty}
      </Typography>
    );
  }
  return (
    <Box component="ul" sx={{ ...PLAIN_LIST, gap: 1, maxHeight: 420, overflowY: 'auto' }}>
      {cards.map((card) => (
        <OverviewCardRow key={card.id} card={card} />
      ))}
    </Box>
  );
}

/** 單一數列的橫條圖：同一色相，名稱與數字直接標示。 */
function PriorityBars({ data }: { data: DashboardDto }) {
  const items = [...data.openByPriority].reverse();
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <Box component="ul" sx={{ ...PLAIN_LIST, gap: 1 }}>
      {items.map((item) => (
        <Box
          component="li"
          key={item.priority}
          title={`${PRIORITY_LABELS[item.priority]}：${item.count} 張`}
          sx={{ display: 'grid', gridTemplateColumns: '3em 1fr 3em', alignItems: 'center', gap: 1 }}
        >
          <Typography variant="body2">{PRIORITY_LABELS[item.priority]}</Typography>
          <Box aria-hidden sx={{ height: 14 }}>
            <Box
              sx={{
                height: '100%',
                width: `${(item.count / max) * 100}%`,
                bgcolor: 'primary.main',
                borderRadius: '0 4px 4px 0',
              }}
            />
          </Box>
          <Typography variant="body2" sx={{ textAlign: 'right' }}>
            {item.count} 張
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function RecentActivities({ items }: { items: DashboardActivityDto[] }) {
  if (items.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        還沒有活動紀錄。
      </Typography>
    );
  }
  return (
    <Box component="ul" sx={{ ...PLAIN_LIST, gap: 1.5 }}>
      {items.map(({ boardName, activity }) => (
        <Box component="li" key={activity.id} sx={{ display: 'flex', gap: 1.5 }}>
          <UserAvatar name={activity.actorName} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
              {describeActivity(activity)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {boardName}・{formatDateTime(activity.createdAt)}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
