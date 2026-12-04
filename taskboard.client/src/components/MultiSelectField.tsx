import Autocomplete from '@mui/material/Autocomplete';
import Checkbox from '@mui/material/Checkbox';
import Chip, { type ChipProps } from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import type { ReactElement } from 'react';

export interface Option {
  id: number;
  label: string;
}

interface Props {
  label: string;
  options: Option[];
  value: number[];
  disabled?: boolean;
  error?: string;
  helperText?: string;
  /** 已選項目的外觀；須把 props（含 onDelete）傳給 Chip。 */
  renderChip?: (
    option: Option,
    props: Pick<ChipProps, 'className' | 'disabled' | 'tabIndex' | 'onDelete'>,
  ) => ReactElement;
  onChange: (value: number[]) => void;
}

/** 多選欄位：下拉選項附勾選框，已選項目可按「×」移除。 */
export function MultiSelectField({
  label,
  options,
  value,
  disabled,
  error,
  helperText,
  renderChip,
  onChange,
}: Props) {
  const selected = value.flatMap((id) => options.filter((option) => option.id === id));

  return (
    <Autocomplete
      multiple
      disableCloseOnSelect
      disabled={disabled}
      options={options}
      value={selected}
      getOptionLabel={(option) => option.label}
      getOptionKey={(option) => option.id}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      noOptionsText="沒有可選的項目"
      openText="展開"
      closeText="收合"
      clearText="全部清除"
      onChange={(_, next) => onChange(next.map((option) => option.id))}
      renderOption={({ key, ...props }, option, state) => (
        <li key={key} {...props}>
          <Checkbox size="small" checked={state.selected} sx={{ mr: 1, p: 0 }} />
          {option.label}
        </li>
      )}
      renderValue={(items, getItemProps) =>
        items.map((option, index) => {
          const { key, ...props } = getItemProps({ index });
          return renderChip ? (
            <span key={key}>{renderChip(option, props)}</span>
          ) : (
            <Chip key={key} size="small" label={option.label} {...props} />
          );
        })
      }
      renderInput={(params) => (
        <TextField {...params} label={label} error={Boolean(error)} helperText={error ?? helperText} />
      )}
    />
  );
}
