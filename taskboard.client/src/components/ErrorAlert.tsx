import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

interface Props {
  message: string | null;
  onRetry?: () => void;
  onClose?: () => void;
}

/** message 為 null 時不顯示。 */
export function ErrorAlert({ message, onRetry, onClose }: Props) {
  if (!message) return null;
  return (
    <Alert
      severity="error"
      sx={{ mb: 2 }}
      onClose={onClose}
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            重試
          </Button>
        )
      }
    >
      {message}
    </Alert>
  );
}
