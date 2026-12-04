import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** 以查詢參數 ?card= 記錄開啟中的卡片面板；值不是正整數時視為未開啟。 */
export function useSelectedCard() {
  const [params, setParams] = useSearchParams();
  const value = params.get('card');
  const cardId = value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;

  // 只動 card，其他查詢參數（篩選等）保留。
  const open = useCallback(
    (id: number) =>
      setParams((previous) => {
        const next = new URLSearchParams(previous);
        next.set('card', String(id));
        return next;
      }),
    [setParams],
  );
  const close = useCallback(
    () =>
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.delete('card');
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  return { cardId, open, close };
}
