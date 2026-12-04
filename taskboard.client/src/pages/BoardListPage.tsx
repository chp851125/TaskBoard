import AvatarGroup from '@mui/material/AvatarGroup';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { canManageBoard } from '../auth/boardPermissions';
import { BOARD_ROLE_LABELS } from '../components/boardConstants';
import { CreateBoardDialog } from '../components/CreateBoardDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorAlert } from '../components/ErrorAlert';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { ProgressMeter } from '../components/ProgressMeter';
import { UserAvatar } from '../components/UserAvatar';
import { useResource } from '../hooks/useResource';
import { HOVER_LIFT } from '../theme';
import type { BoardRole } from '../types';

const ROLE_ACCENTS: Record<BoardRole, string> = {
  owner: 'primary.main',
  editor: 'success.main',
  viewer: 'grey.500',
};

export function BoardListPage() {
  const { data: boards, error, loading, reload } = useResource(boardsApi.getMine);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        title="我的看板"
        description={boards ? `共 ${boards.length} 個看板` : undefined}
        actions={
          <Button variant="contained" onClick={() => setCreating(true)}>
            建立看板
          </Button>
        }
      />

      <ErrorAlert message={error} onRetry={() => void reload()} />
      {loading && <LoadingState />}
      {boards?.length === 0 && <EmptyState>目前沒有任何看板，請點「建立看板」開始。</EmptyState>}

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))',
        }}
      >
        {boards?.map((board) => (
          <Card
            key={board.id}
            variant="outlined"
            sx={{
              display: 'flex',
              flexDirection: 'column',
              borderTop: '6px solid',
              borderTopColor: ROLE_ACCENTS[board.myRole],
              ...HOVER_LIFT,
            }}
          >
            <CardActionArea component={Link} to={`/boards/${board.id}`} sx={{ flexGrow: 1 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                  <Typography
                    variant="h6"
                    component="h2"
                    sx={{ flexGrow: 1, overflowWrap: 'anywhere' }}
                  >
                    {board.name}
                  </Typography>
                  <Chip size="small" color="primary" label={BOARD_ROLE_LABELS[board.myRole]} />
                </Box>
                <Typography
                  color="text.secondary"
                  sx={{ mb: 2, minHeight: 48, overflowWrap: 'anywhere' }}
                >
                  {board.description || '（沒有說明）'}
                </Typography>
                <ProgressMeter
                  done={board.doneCount}
                  total={board.cardCount}
                  label={`${board.name} 完成進度`}
                />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2, flexWrap: 'wrap' }}>
                  <AvatarGroup
                    max={5}
                    sx={{ '& .MuiAvatar-root': { width: 28, height: 28, fontSize: 11 } }}
                  >
                    {board.memberNames.map((name, index) => (
                      <UserAvatar key={index} name={name} />
                    ))}
                  </AvatarGroup>
                  <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                    {board.memberCount} 位成員・{board.cardCount} 張卡片
                  </Typography>
                  {board.overdueCount > 0 && (
                    <Chip size="small" color="error" label={`逾期 ${board.overdueCount}`} />
                  )}
                </Box>
              </CardContent>
            </CardActionArea>
            {canManageBoard(board.myRole) && (
              <CardActions sx={{ justifyContent: 'flex-end' }}>
                <Button size="small" component={Link} to={`/boards/${board.id}/manage`}>
                  管理
                </Button>
              </CardActions>
            )}
          </Card>
        ))}
      </Box>

      {creating && (
        <CreateBoardDialog
          onClose={() => setCreating(false)}
          onCreated={(board) => navigate(`/boards/${board.id}`)}
        />
      )}
    </>
  );
}
