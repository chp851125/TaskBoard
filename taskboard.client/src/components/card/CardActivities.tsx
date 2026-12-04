import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useCallback } from 'react';
import { activitiesApi } from '../../api/activitiesApi';
import { useResource } from '../../hooks/useResource';
import { ActivityList } from '../ActivityList';
import { ErrorAlert } from '../ErrorAlert';
import { LoadingState } from '../LoadingState';

interface Props {
  boardId: number;
  cardId: number;
  /** 改變時重抓（卡片被修改、新增了留言）。 */
  revision: string;
}

/** 卡片詳細面板內的活動紀錄。 */
export function CardActivities({ boardId, cardId, revision }: Props) {
  const load = useCallback(() => activitiesApi.getByCard(boardId, cardId), [boardId, cardId]);
  const { data, error, loading, reload } = useResource(load, revision);

  return (
    <Box component="section" aria-labelledby="card-activities">
      <Typography id="card-activities" variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
        活動紀錄
      </Typography>
      <ErrorAlert message={error} onRetry={() => void reload()} />
      {loading && <LoadingState />}
      {data?.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
          還沒有活動紀錄。
        </Typography>
      )}
      {data && data.length > 0 && <ActivityList activities={data} label="卡片活動" />}
    </Box>
  );
}
