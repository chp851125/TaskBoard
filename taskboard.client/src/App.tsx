import Box from '@mui/material/Box';
import { Fragment, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { RequireAuth } from './auth/RequireAuth';
import { AppLayout } from './components/AppLayout';
import { DevToolbar } from './components/DevToolbar';
import { ArchivedCardsPage } from './pages/ArchivedCardsPage';
import { BoardActivitiesPage } from './pages/BoardActivitiesPage';
import { BoardListPage } from './pages/BoardListPage';
import { BoardManagePage } from './pages/BoardManagePage';
import { BoardPage } from './pages/BoardPage';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { DelayReportPage } from './pages/DelayReportPage';
import { GanttPage } from './pages/GanttPage';
import { NewBoardPage } from './pages/NewBoardPage';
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
              <Route index element={<BoardListPage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="delays" element={<DelayReportPage />} />
              <Route path="boards/new" element={<NewBoardPage />} />
              <Route path="boards/:boardId" element={<BoardPage />} />
              <Route path="boards/:boardId/gantt" element={<GanttPage />} />
              <Route path="boards/:boardId/activities" element={<BoardActivitiesPage />} />
              <Route path="boards/:boardId/archived" element={<ArchivedCardsPage />} />
              <Route path="boards/:boardId/manage" element={<BoardManagePage />} />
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
