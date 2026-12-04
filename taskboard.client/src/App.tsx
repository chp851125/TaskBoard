import Box from '@mui/material/Box';
import { Fragment, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { RequireAuth } from './auth/RequireAuth';
import { AppLayout } from './components/AppLayout';
import { DevToolbar } from './components/DevToolbar';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';

function App() {
  // 重置測試資料後遞增，讓目前頁面重新掛載並重抓資料。
  const [dataVersion, setDataVersion] = useState(0);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Fragment key={dataVersion}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          {/* 其他路由一律掛在 RequireAuth 之下。 */}
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </Fragment>
      {import.meta.env.DEV && <DevToolbar onReset={() => setDataVersion((v) => v + 1)} />}
    </Box>
  );
}

export default App;
