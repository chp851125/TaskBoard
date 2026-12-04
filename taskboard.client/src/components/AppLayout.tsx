import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { GLOBAL_ROLE_LABELS } from './roleLabels';

const NAV_ITEMS = [
  { to: '/', label: '我的看板' },
  { to: '/dashboard', label: '總覽' },
  { to: '/calendar', label: '行事曆' },
  { to: '/delays', label: '落後分析' },
];

/** 登入後頁面的共用版面。 */
export function AppLayout() {
  const { user, logout } = useAuth();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const closeMenu = () => setMenuAnchor(null);
  if (!user) return null; // 只會掛在 RequireAuth 之下。

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6" component="span">
            TaskBoard
          </Typography>
          <Box component="nav" sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1, flexGrow: 1 }}>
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
          <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 2 }}>
            <Typography component="span">{user.displayName}</Typography>
            <Chip
              size="small"
              label={GLOBAL_ROLE_LABELS[user.role]}
              sx={{ color: 'inherit', bgcolor: 'rgba(255, 255, 255, 0.2)' }}
            />
            <Button color="inherit" variant="outlined" onClick={logout}>
              登出
            </Button>
          </Box>
          {/* 手機寬度：導覽與帳號收進選單。 */}
          <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexGrow: 1, justifyContent: 'flex-end' }}>
            <Button
              color="inherit"
              aria-haspopup="menu"
              aria-expanded={menuAnchor !== null}
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              ☰ 選單
            </Button>
          </Box>
          <Menu anchorEl={menuAnchor} open={menuAnchor !== null} onClose={closeMenu}>
            <MenuItem disabled sx={{ '&.Mui-disabled': { opacity: 1 } }}>
              {user.displayName}（{GLOBAL_ROLE_LABELS[user.role]}）
            </MenuItem>
            <Divider />
            {NAV_ITEMS.map((item) => (
              <MenuItem key={item.to} component={Link} to={item.to} onClick={closeMenu}>
                {item.label}
              </MenuItem>
            ))}
            <MenuItem
              onClick={() => {
                closeMenu();
                logout();
              }}
            >
              登出
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Container component="main" maxWidth="xl" sx={{ py: 3, width: '100%' }}>
        {/* 換使用者時重新掛載頁面，避免殘留前一位使用者的資料。 */}
        <Outlet key={user.id} />
      </Container>
    </>
  );
}
