import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

/** 路由保護：未登入導向 /login，並記住原本要去的路徑。 */
export function RequireAuth() {
  const { state, retry, logout } = useAuth();
  const location = useLocation();

  if (state.status === 'loading') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}>
        <CircularProgress aria-label="載入中" />
      </Box>
    );
  }

  if (state.status === 'error') {
    return (
      <Box sx={{ maxWidth: 480, mx: 'auto', p: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {state.message}
        </Alert>
        <Button variant="contained" onClick={retry} sx={{ mr: 1 }}>
          重試
        </Button>
        <Button onClick={logout}>回登入頁</Button>
      </Box>
    );
  }

  if (state.status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
