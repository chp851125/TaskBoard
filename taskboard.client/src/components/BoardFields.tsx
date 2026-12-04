import TextField from '@mui/material/TextField';
import { BOARD_DESCRIPTION_MAX, BOARD_NAME_MAX } from './boardConstants';

interface Props {
  autoFocus?: boolean;
  name: string;
  description: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
}

/** 看板名稱與說明欄位（建立與設定共用）。 */
export function BoardFields({
  autoFocus,
  name,
  description,
  onNameChange,
  onDescriptionChange,
}: Props) {
  return (
    <>
      <TextField
        label="看板名稱"
        required
        autoFocus={autoFocus}
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        slotProps={{ htmlInput: { maxLength: BOARD_NAME_MAX } }}
      />
      <TextField
        label="看板說明"
        multiline
        minRows={3}
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        slotProps={{ htmlInput: { maxLength: BOARD_DESCRIPTION_MAX } }}
      />
    </>
  );
}
