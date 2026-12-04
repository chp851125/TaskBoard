import { useState } from 'react';
import { boardsApi } from '../api/boardsApi';
import { useAction } from '../hooks/useAction';
import type { BoardDetailDto } from '../types';
import { BoardFields } from './BoardFields';
import { FormDialog } from './FormDialog';

interface Props {
  onCreated: (board: BoardDetailDto) => void;
  onClose: () => void;
}

export function CreateBoardDialog({ onCreated, onClose }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { busy, error, run } = useAction();

  const submit = () =>
    void run(async () => onCreated(await boardsApi.create({ name, description })));

  return (
    <FormDialog
      title="建立看板"
      submitLabel="建立"
      busy={busy}
      error={error}
      onSubmit={submit}
      onClose={onClose}
    >
      <BoardFields
        autoFocus
        name={name}
        description={description}
        onNameChange={setName}
        onDescriptionChange={setDescription}
      />
    </FormDialog>
  );
}
