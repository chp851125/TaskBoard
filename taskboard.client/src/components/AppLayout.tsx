import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { GLOBAL_ROLE_LABELS } from './roleLabels';

const NAV_ITEMS = [{ to: '/', label: '我的看板' }];

/** 登入後頁面的共用版面。 */
export function AppLayout() {
  const { user, logout } = useAuth();
  if (!user) return null; // 只會掛在 RequireAuth 之下。

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6" component="span">
            TaskBoard
          </Typography>
          <Box component="nav" sx={{ display: 'flex', gap: 1, flexGrow: 1 }}>
            {NAV_ITEMS.map((item) => (
              <Button
                key={item.to}
                color="inherit"
                component={NavLink}
                to={item.to}
                end
                sx={{ '&.active': { textDecoration: 'underline', textUnderlineOffset: 6 } }}
              >
                {item.label}
              </Button>
            ))}
          </Box>
          <Typography component="span">{user.displayName}</Typography>
          <Chip
            size="small"
            label={GLOBAL_ROLE_LABELS[user.role]}
            sx={{ color: 'inherit', bgcolor: 'rgba(255, 255, 255, 0.2)' }}
          />
          <Button color="inherit" variant="outlined" onClick={logout}>
            登出
          </Button>
        </Toolbar>
      </AppBar>
      <Container component="main" sx={{ py: 3, width: '100%' }}>
        {/* 換使用者時重新掛載頁面，避免殘留前一位使用者的資料。 */}
        <Outlet key={user.id} />
      </Container>
    </>
  );
}
