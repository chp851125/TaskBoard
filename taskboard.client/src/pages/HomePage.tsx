import Typography from '@mui/material/Typography';
import { useAuth } from '../auth/useAuth';

export function HomePage() {
  const { user } = useAuth();
  return (
    <>
      <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
        歡迎，{user?.displayName}
      </Typography>
      <Typography color="text.secondary">看板功能將在後續階段加入。</Typography>
    </>
  );
}
