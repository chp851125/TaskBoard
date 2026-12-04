import { createTheme } from '@mui/material/styles';

const CARD_SHADOW = '0 1px 2px rgba(16, 24, 40, 0.06), 0 2px 8px rgba(16, 24, 40, 0.06)';

export const theme = createTheme({
  palette: {
    primary: { main: '#3949ab' },
    background: { default: '#eef1f7', paper: '#ffffff' },
    divider: '#dfe3ec',
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'system-ui, "Segoe UI", Roboto, "Microsoft JhengHei", sans-serif',
    h5: { fontWeight: 700 },
  },
  components: {
    MuiPaper: {
      styleOverrides: { outlined: { boxShadow: CARD_SHADOW } },
    },
    MuiTextField: {
      styleOverrides: { root: { '& .MuiOutlinedInput-root': { backgroundColor: '#ffffff' } } },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600 } },
    },
  },
});

/** 卡片可點擊時的浮起效果。 */
export const HOVER_LIFT = {
  transition: 'box-shadow 0.15s, transform 0.15s',
  '&:hover': { boxShadow: '0 6px 18px rgba(16, 24, 40, 0.14)', transform: 'translateY(-2px)' },
  '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } },
} as const;
