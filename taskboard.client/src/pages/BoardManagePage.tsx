import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import { canManageBoard } from '../auth/boardPermissions';
import { LoadingState } from '../components/LoadingState';
import { BoardSettingsPanel } from '../components/manage/BoardSettingsPanel';
import { ColumnsPanel } from '../components/manage/ColumnsPanel';
import { LabelsPanel } from '../components/manage/LabelsPanel';
import { MembersPanel } from '../components/manage/MembersPanel';
import { MilestonesPanel } from '../components/manage/MilestonesPanel';
import { PageHeader } from '../components/PageHeader';
import { useBoardId } from '../hooks/useBoardId';
import { useResource } from '../hooks/useResource';
import { ForbiddenPage } from './ForbiddenPage';
import { NotFoundPage } from './NotFoundPage';
import { PageError } from './PageError';

const TABS = [
  { label: '看板設定', Panel: BoardSettingsPanel },
  { label: '成員', Panel: MembersPanel },
  { label: '欄位', Panel: ColumnsPanel },
  { label: '標籤', Panel: LabelsPanel },
  { label: '里程碑', Panel: MilestonesPanel },
];

export function BoardManagePage() {
  const boardId = useBoardId();
  return boardId === null ? <NotFoundPage /> : <ManageView boardId={boardId} />;
}

function ManageView({ boardId }: { boardId: number }) {
  const load = useCallback(() => boardsApi.get(boardId), [boardId]);
  const resource = useResource(load);
  const { data: board, loading, reload } = resource;
  const [tab, setTab] = useState(0);
  const { Panel } = TABS[tab];

  return (
    <>
      <Button component={Link} to={board ? `/boards/${boardId}` : '/'} size="small" sx={{ mb: 1 }}>
        {board ? '← 回看板' : '← 我的看板'}
      </Button>
      <PageError resource={resource} />
      {loading && <LoadingState />}
      {board && !canManageBoard(board.myRole) && (
        <ForbiddenPage message="只有看板擁有者或系統管理員可以管理此看板。" />
      )}
      {board && canManageBoard(board.myRole) && (
        <>
          <PageHeader title={`看板管理：${board.name}`} />
          <Paper variant="outlined" sx={{ px: { xs: 1.5, sm: 3 }, pb: 3 }}>
            <Tabs
              value={tab}
              onChange={(_, value: number) => setTab(value)}
              variant="scrollable"
              allowScrollButtonsMobile
              aria-label="看板管理分頁"
              sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}
            >
              {TABS.map((item) => (
                <Tab key={item.label} label={item.label} />
              ))}
            </Tabs>
            <Box>
              <Panel board={board} onChanged={reload} />
            </Box>
          </Paper>
        </>
      )}
    </>
  );
}
