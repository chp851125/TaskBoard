import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <>
      <Typography variant="h5" component="h1" sx={{ mb: 2 }}>
        找不到這個頁面
      </Typography>
      <Button variant="contained" component={Link} to="/">
        回我的看板
      </Button>
    </>
  );
}
