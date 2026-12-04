import Chip, { type ChipProps } from '@mui/material/Chip';
import type { LabelDto } from '../types';

type Props = Omit<ChipProps, 'label' | 'sx'> & { label: Pick<LabelDto, 'name' | 'color'> };

/** 帶 onDelete 時顯示「×」。其餘屬性傳給 Chip。 */
export function LabelChip({ label, ...rest }: Props) {
  return (
    <Chip
      size="small"
      {...rest}
      label={label.name}
      sx={(theme) => {
        const text = theme.palette.getContrastText(label.color);
        return {
          bgcolor: label.color,
          color: text,
          '& .MuiChip-deleteIcon': { color: text, opacity: 0.75 },
          '& .MuiChip-deleteIcon:hover': { color: text, opacity: 1 },
        };
      }}
    />
  );
}
