import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';

interface Props {
  title: string;
  message: string;
}

/** 整頁的錯誤畫面（找不到、無權限）。 */
export function ErrorPage({ title, message }: Props) {
  return (
    <Box sx={{ textAlign: 'center', py: 6 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {message}
      </Typography>
      <Button variant="contained" component={Link} to="/">
        回我的看板
      </Button>
    </Box>
  );
}
