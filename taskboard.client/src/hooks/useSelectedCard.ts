import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** 以查詢參數 ?card= 記錄開啟中的卡片面板；值不是正整數時視為未開啟。 */
export function useSelectedCard() {
  const [params, setParams] = useSearchParams();
  const value = params.get('card');
  const cardId = value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;

  const open = useCallback((id: number) => setParams({ card: String(id) }), [setParams]);
  const close = useCallback(() => setParams({}, { replace: true }), [setParams]);

  return { cardId, open, close };
}
