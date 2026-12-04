import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { boardsApi } from '../api/boardsApi';
import {
  BOARD_ROLE_LABELS,
  BOARD_ROLES,
  COLUMN_NAME_MAX,
  DEFAULT_LABEL_COLOR,
  LABEL_NAME_MAX,
  MILESTONE_NAME_MAX,
} from '../components/boardConstants';
import { BoardFields } from '../components/BoardFields';
import { ErrorAlert } from '../components/ErrorAlert';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { useAction } from '../hooks/useAction';
import { useResource } from '../hooks/useResource';
import type { BoardRole } from '../types';

interface MemberRow {
  key: number;
  userId: string;
  role: BoardRole;
}
interface ColumnRow {
  key: number;
  name: string;
  wip: string;
  isDoneColumn: boolean;
}
interface LabelRow {
  key: number;
  name: string;
  color: string;
}
interface MilestoneRow {
  key: number;
  name: string;
  dueDate: string;
}

const DEFAULT_COLUMNS: ColumnRow[] = [
  { key: -3, name: '待辦', wip: '', isDoneColumn: false },
  { key: -2, name: '進行中', wip: '', isDoneColumn: false },
  { key: -1, name: '完成', wip: '', isDoneColumn: true },
];

const isWipInvalid = (wip: string) => wip.trim() !== '' && !/^[1-9]\d{0,3}$/.test(wip.trim());

/** 一次填完看板資料、成員、欄位、標籤與里程碑後建立；按「建立看板」前不會產生任何資料。 */
export function NewBoardPage() {
  const navigate = useNavigate();
  const candidates = useResource(boardsApi.getNewBoardCandidates);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [columns, setColumns] = useState(DEFAULT_COLUMNS);
  const [labels, setLabels] = useState<LabelRow[]>([]);
  const [milestones, setMilestones] = useState<MilestoneRow[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const { busy, error, run, clearError } = useAction();
  const nextKey = useRef(0);
  const newKey = () => ++nextKey.current;

  function validate(): string | null {
    if (!name.trim()) return '請輸入看板名稱。';
    if (members.some((m) => !m.userId)) return '有成員尚未選擇使用者，請選擇或移除該列。';
    if (columns.some((c) => !c.name.trim())) return '欄位名稱不可空白。';
    if (columns.some((c) => isWipInvalid(c.wip))) return 'WIP 上限請輸入 1～9999 的整數，或留空。';
    if (labels.some((l) => !l.name.trim())) return '標籤名稱不可空白，請填寫或移除該列。';
    if (milestones.some((m) => !m.name.trim() || !m.dueDate)) {
      return '里程碑需要名稱與日期，請填寫或移除該列。';
    }
    return null;
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    const found = validate();
    setProblem(found);
    if (found) return;
    await run(async () => {
      const board = await boardsApi.create({
        name,
        description,
        members: members.map((m) => ({ userId: Number(m.userId), role: m.role })),
        columns: columns.map((c) => ({
          name: c.name,
          wipLimit: c.wip.trim() ? Number(c.wip) : null,
          isDoneColumn: c.isDoneColumn,
        })),
        labels: labels.map(({ name, color }) => ({ name, color })),
        milestones: milestones.map(({ name, dueDate }) => ({ name, dueDate })),
      });
      navigate(`/boards/${board.id}`, { replace: true });
    });
  }

  /** 新欄位放在完成欄之前。 */
  function addColumn() {
    const row = { key: newKey(), name: '', wip: '', isDoneColumn: false };
    setColumns((rows) => {
      const done = rows.findIndex((c) => c.isDoneColumn);
      return [...rows.slice(0, done), row, ...rows.slice(done)];
    });
  }

  return (
    <Box component="form" onSubmit={submit} noValidate>
      <Button component={Link} to="/" size="small" sx={{ mb: 1 }}>
        ← 我的看板
      </Button>
      <PageHeader title="建立看板" description="填好下列內容後按一次「建立看板」即可開始使用。" />

      <Stack spacing={2}>
        <SectionCard title="看板資料">
          <Stack spacing={2}>
            <BoardFields
              autoFocus
              name={name}
              description={description}
              onNameChange={setName}
              onDescriptionChange={setDescription}
            />
          </Stack>
        </SectionCard>

        <SectionCard
          title="成員"
          action={
            <Button
              size="small"
              disabled={!candidates.data || members.length >= candidates.data.length}
              onClick={() =>
                setMembers((rows) => [...rows, { key: newKey(), userId: '', role: 'editor' }])
              }
            >
              ＋ 新增成員
            </Button>
          }
        >
          <ErrorAlert message={candidates.error} onRetry={() => void candidates.reload()} />
          <Hint>您會自動成為擁有者。</Hint>
          {members.map((row, index) => (
            <Row
              key={row.key}
              removeLabel={`移除第 ${index + 1} 位成員`}
              onRemove={() => setMembers((rows) => rows.filter((r) => r.key !== row.key))}
            >
              <TextField
                select
                size="small"
                label="使用者"
                value={row.userId}
                onChange={(e) => setMembers(patch<MemberRow>(row.key, { userId: e.target.value }))}
                sx={{ flex: '1 1 220px' }}
              >
                {(candidates.data ?? [])
                  .filter(
                    (c) =>
                      String(c.userId) === row.userId ||
                      !members.some((m) => m.userId === String(c.userId)),
                  )
                  .map((c) => (
                    <MenuItem key={c.userId} value={String(c.userId)}>
                      {c.displayName}（{c.username}）
                    </MenuItem>
                  ))}
              </TextField>
              <TextField
                select
                size="small"
                label="角色"
                value={row.role}
                onChange={(e) => setMembers(patch<MemberRow>(row.key, { role: e.target.value as BoardRole }))}
                sx={{ minWidth: 120 }}
              >
                {BOARD_ROLES.map((role) => (
                  <MenuItem key={role} value={role}>
                    {BOARD_ROLE_LABELS[role]}
                  </MenuItem>
                ))}
              </TextField>
            </Row>
          ))}
        </SectionCard>

        <SectionCard
          title="欄位"
          action={
            <Button size="small" onClick={addColumn}>
              ＋ 新增欄位
            </Button>
          }
        >
          <Hint>WIP 上限留空表示不限。完成欄固定一個，不可移除。</Hint>
          {columns.map((row, index) => (
            <Row
              key={row.key}
              removeLabel={`移除第 ${index + 1} 個欄位`}
              onRemove={
                row.isDoneColumn
                  ? undefined
                  : () => setColumns((rows) => rows.filter((r) => r.key !== row.key))
              }
            >
              <TextField
                size="small"
                label={row.isDoneColumn ? '完成欄名稱' : '欄位名稱'}
                value={row.name}
                onChange={(e) => setColumns(patch<ColumnRow>(row.key, { name: e.target.value }))}
                slotProps={{ htmlInput: { maxLength: COLUMN_NAME_MAX } }}
                sx={{ flex: '1 1 220px' }}
              />
              <TextField
                size="small"
                label="WIP 上限"
                value={row.wip}
                disabled={row.isDoneColumn}
                error={isWipInvalid(row.wip)}
                onChange={(e) => setColumns(patch<ColumnRow>(row.key, { wip: e.target.value }))}
                slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                sx={{ width: 120 }}
              />
            </Row>
          ))}
        </SectionCard>

        <SectionCard
          title="標籤"
          action={
            <Button
              size="small"
              onClick={() =>
                setLabels((rows) => [
                  ...rows,
                  { key: newKey(), name: '', color: DEFAULT_LABEL_COLOR },
                ])
              }
            >
              ＋ 新增標籤
            </Button>
          }
        >
          {labels.length === 0 && <Hint>尚未加入標籤，之後也可以在看板管理新增。</Hint>}
          {labels.map((row, index) => (
            <Row
              key={row.key}
              removeLabel={`移除第 ${index + 1} 個標籤`}
              onRemove={() => setLabels((rows) => rows.filter((r) => r.key !== row.key))}
            >
              <TextField
                size="small"
                label="標籤名稱"
                value={row.name}
                onChange={(e) => setLabels(patch<LabelRow>(row.key, { name: e.target.value }))}
                slotProps={{ htmlInput: { maxLength: LABEL_NAME_MAX } }}
                sx={{ flex: '1 1 220px' }}
              />
              <TextField
                type="color"
                size="small"
                label="顏色"
                value={row.color}
                onChange={(e) => setLabels(patch<LabelRow>(row.key, { color: e.target.value }))}
                sx={{ width: 100 }}
              />
            </Row>
          ))}
        </SectionCard>

        <SectionCard
          title="里程碑"
          action={
            <Button
              size="small"
              onClick={() =>
                setMilestones((rows) => [...rows, { key: newKey(), name: '', dueDate: '' }])
              }
            >
              ＋ 新增里程碑
            </Button>
          }
        >
          {milestones.length === 0 && <Hint>里程碑是重要的交付日期，會顯示在甘特圖上。</Hint>}
          {milestones.map((row, index) => (
            <Row
              key={row.key}
              removeLabel={`移除第 ${index + 1} 個里程碑`}
              onRemove={() => setMilestones((rows) => rows.filter((r) => r.key !== row.key))}
            >
              <TextField
                size="small"
                label="里程碑名稱"
                value={row.name}
                onChange={(e) => setMilestones(patch<MilestoneRow>(row.key, { name: e.target.value }))}
                slotProps={{ htmlInput: { maxLength: MILESTONE_NAME_MAX } }}
                sx={{ flex: '1 1 220px' }}
              />
              <TextField
                type="date"
                size="small"
                label="日期"
                value={row.dueDate}
                onChange={(e) => setMilestones(patch<MilestoneRow>(row.key, { dueDate: e.target.value }))}
                slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: '9999-12-31' } }}
              />
            </Row>
          ))}
        </SectionCard>

        <Box>
          <ErrorAlert message={problem ?? error} />
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
            <Button component={Link} to="/" disabled={busy}>
              取消
            </Button>
            <Button type="submit" variant="contained" loading={busy}>
              建立看板
            </Button>
          </Box>
        </Box>
      </Stack>
    </Box>
  );
}

/** 產生「只改某一列」的 state 更新函式。 */
function patch<T extends { key: number }>(key: number, changes: Partial<T>) {
  return (rows: T[]) => rows.map((row) => (row.key === key ? { ...row, ...changes } : row));
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
      {children}
    </Typography>
  );
}

interface RowProps {
  removeLabel: string;
  /** 省略代表不可移除。 */
  onRemove?: () => void;
  children: ReactNode;
}

function Row({ removeLabel, onRemove, children }: RowProps) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', mb: 1.5 }}>
      {children}
      <Button color="error" size="small" aria-label={removeLabel} disabled={!onRemove} onClick={onRemove}>
        移除
      </Button>
    </Box>
  );
}
