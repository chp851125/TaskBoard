import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useAction } from '../hooks/useAction';
import { FormDialog } from './FormDialog';

interface Props {
  title: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
  children: ReactNode;
}

/** 刪除等不可復原操作的確認。成功後自動關閉，失敗則在對話框內顯示錯誤。 */
export function ConfirmDialog({ title, confirmLabel, onConfirm, onClose, children }: Props) {
  const { busy, error, run } = useAction();

  async function handleConfirm() {
    if (await run(onConfirm)) onClose();
  }

  return (
    <FormDialog
      title={title}
      submitLabel={confirmLabel}
      submitColor="error"
      busy={busy}
      error={error}
      onSubmit={() => void handleConfirm()}
      onClose={onClose}
    >
      <Typography component="div">{children}</Typography>
    </FormDialog>
  );
}
