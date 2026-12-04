export type GanttState = 'done' | 'overdue' | 'atRisk' | 'open';

export const GANTT_STATES: Record<GanttState, { label: string; mark: string; color: string }> = {
  open: { label: '進行中／未開始', mark: '', color: '#3949ab' },
  atRisk: { label: '有延遲風險', mark: '！', color: '#ed6c02' },
  overdue: { label: '已逾期', mark: '⚠', color: '#d32f2f' },
  done: { label: '已完成', mark: '✓', color: '#2e7d32' },
};
