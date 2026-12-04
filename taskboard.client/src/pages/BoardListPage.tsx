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
import { useResource } from '../hooks/useResource';

export function BoardListPage() {
  const { data: boards, error, loading, reload } = useResource(boardsApi.getMine);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Typography variant="h5" component="h1" sx={{ flexGrow: 1 }}>
          我的看板
        </Typography>
        <Button variant="contained" onClick={() => setCreating(true)}>
          建立看板
        </Button>
      </Box>

      <ErrorAlert message={error} onRetry={() => void reload()} />
      {loading && <LoadingState />}
      {boards?.length === 0 && <EmptyState>目前沒有任何看板，請點「建立看板」開始。</EmptyState>}

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        }}
      >
        {boards?.map((board) => (
          <Card key={board.id} variant="outlined" sx={{ display: 'flex', flexDirection: 'column' }}>
            <CardActionArea component={Link} to={`/boards/${board.id}`} sx={{ flexGrow: 1 }}>
              <CardContent>
                <Typography variant="h6" component="h2" sx={{ overflowWrap: 'anywhere' }}>
                  {board.name}
                </Typography>
                <Typography
                  color="text.secondary"
                  sx={{ mb: 2, minHeight: 48, overflowWrap: 'anywhere' }}
                >
                  {board.description || '（沒有說明）'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Chip size="small" color="primary" label={BOARD_ROLE_LABELS[board.myRole]} />
                  <Typography variant="body2" color="text.secondary">
                    {board.memberCount} 位成員・{board.cardCount} 張卡片
                  </Typography>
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
