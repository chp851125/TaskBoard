import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Pagination from '@mui/material/Pagination';
import PaginationItem from '@mui/material/PaginationItem';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { activitiesApi } from '../api/activitiesApi';
import { boardsApi } from '../api/boardsApi';
import { ActivityList } from '../components/ActivityList';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { useBoardId } from '../hooks/useBoardId';
import { useResource } from '../hooks/useResource';
import { NotFoundPage } from './NotFoundPage';
import { PageError } from './PageError';

export function BoardActivitiesPage() {
  const boardId = useBoardId();
  return boardId === null ? <NotFoundPage /> : <ActivitiesView boardId={boardId} />;
}

function ActivitiesView({ boardId }: { boardId: number }) {
  const [params] = useSearchParams();
  const value = params.get('page');
  // 頁碼記在 ?page=；不是正整數時視為第 1 頁。
  const page = value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : 1;
  const load = useCallback(
    async () => {
      const [board, result] = await Promise.all([
        boardsApi.get(boardId),
        activitiesApi.getByBoard(boardId, page),
      ]);
      return { board, result };
    },
    [boardId, page],
  );
  const resource = useResource(load);
  const { data, loading } = resource;
  const path = `/boards/${boardId}/activities`;

  return (
    <>
      <Button component={Link} to={`/boards/${boardId}`} size="small" sx={{ mb: 1 }}>
        ← 回看板
      </Button>
      <PageError resource={resource} />
      {loading && <LoadingState />}
      {data && (
        <>
          <PageHeader title={`${data.board.name}：活動紀錄`} />
          {data.result.totalCount === 0 ? (
            <EmptyState>這個看板還沒有活動紀錄。</EmptyState>
          ) : data.result.items.length === 0 ? (
            <EmptyState>
              這一頁沒有紀錄。
              <Button component={Link} to={path}>
                回第一頁
              </Button>
            </EmptyState>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary">
                共 {data.result.totalCount} 筆，第 {page} / {data.result.totalPages} 頁
              </Typography>
              <Paper variant="outlined" sx={{ px: 2, mt: 1 }}>
                <ActivityList activities={data.result.items} label="看板活動" />
              </Paper>
            </>
          )}
          {data.result.totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
              <Pagination
                aria-label="活動紀錄分頁"
                count={data.result.totalPages}
                page={Math.min(page, data.result.totalPages)}
                siblingCount={0}
                getItemAriaLabel={(type, target) =>
                  type === 'page' ? `第 ${target} 頁` : type === 'next' ? '下一頁' : '上一頁'
                }
                renderItem={(item) => (
                  <PaginationItem
                    {...item}
                    component={Link}
                    to={item.page === 1 ? path : `${path}?page=${item.page}`}
                  />
                )}
              />
            </Box>
          )}
        </>
      )}
    </>
  );
}
