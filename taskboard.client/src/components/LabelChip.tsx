import Chip from '@mui/material/Chip';
import type { LabelDto } from '../types';

export function LabelChip({ label }: { label: Pick<LabelDto, 'name' | 'color'> }) {
  return (
    <Chip
      size="small"
      label={label.name}
      sx={(theme) => ({ bgcolor: label.color, color: theme.palette.getContrastText(label.color) })}
    />
  );
}
