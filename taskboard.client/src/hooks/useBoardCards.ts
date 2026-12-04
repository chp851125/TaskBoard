import { useCallback } from 'react';
import { cardsApi } from '../api/cardsApi';
import { useResource } from './useResource';

/** 看板的未封存卡片（前置任務選單與名稱顯示用）。 */
export function useBoardCards(boardId: number) {
  const load = useCallback(() => cardsApi.getAll(boardId), [boardId]);
  const { data, error } = useResource(load);
  const cards = data ?? [];
  const cardTitle = (cardId: number) =>
    cards.find((card) => card.id === cardId)?.title ??
    (data ? `卡片 #${cardId}（已封存）` : `卡片 #${cardId}`);
  return { cards, cardTitle, error };
}
