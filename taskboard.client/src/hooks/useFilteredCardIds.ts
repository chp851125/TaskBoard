import { useCallback, useState } from 'react';
import { cardsApi } from '../api/cardsApi';
import type { CardDto, CardFilter } from '../types';
import { useResource } from './useResource';

interface Options {
  boardId: number;
  filter: CardFilter;
  active: boolean;
  /** 看板的卡片資料；重抓後要重新套用篩選。 */
  cards: CardDto[] | undefined;
}

/**
 * 符合篩選條件的卡片 Id（由後端篩選）。null 代表沒有篩選；
 * undefined 代表第一次的結果還沒回來。條件改變時先沿用上一次的結果，避免畫面閃爍。
 */
export function useFilteredCardIds({ boardId, filter, active, cards }: Options) {
  const load = useCallback(
    async () =>
      active ? new Set((await cardsApi.getAll(boardId, filter)).map((card) => card.id)) : null,
    [boardId, filter, active],
  );
  const { data, error, reload } = useResource(load, cards);
  const [last, setLast] = useState<Set<number> | null | undefined>(active ? undefined : null);

  const visibleIds = active ? (data ?? last) : null;
  if (visibleIds !== last) setLast(visibleIds);

  return { visibleIds, error, reload };
}
