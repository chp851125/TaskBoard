import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CARD_PRIORITIES, KEYWORD_MAX } from '../components/boardConstants';
import type { CardFilter } from '../types';

const FILTER_KEYS = ['assigneeId', 'labelId', 'priority', 'isOverdue', 'keyword'] as const;

function parseId(value: string | null): number | undefined {
  return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : undefined;
}

/**
 * 看板篩選條件，記在網址查詢參數（名稱與卡片清單 API 相同），重新整理後保留。
 * 不合法的值視為未篩選。
 */
export function useCardFilter() {
  const [params, setParams] = useSearchParams();
  const assigneeId = parseId(params.get('assigneeId'));
  const labelId = parseId(params.get('labelId'));
  const priority = CARD_PRIORITIES.find((p) => p === params.get('priority'));
  const isOverdue = params.get('isOverdue') === 'true' || undefined;
  const keyword = params.get('keyword')?.trim().slice(0, KEYWORD_MAX) || undefined;

  // 只在條件改變時換參考，讓抓資料的 load 保持穩定。
  const filter = useMemo<CardFilter>(
    () => ({ assigneeId, labelId, priority, isOverdue, keyword }),
    [assigneeId, labelId, priority, isOverdue, keyword],
  );
  const activeCount = Object.values(filter).filter((value) => value !== undefined).length;

  /** 只改有列出的條件；值為 undefined 或空字串代表清除。其他查詢參數保留。 */
  const update = useCallback(
    (changes: CardFilter) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const key of FILTER_KEYS) {
            if (!(key in changes)) continue;
            const value = changes[key];
            if (value === undefined || value === '' || value === false) next.delete(key);
            else next.set(key, String(value));
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const clear = useCallback(
    () =>
      update({
        assigneeId: undefined,
        labelId: undefined,
        priority: undefined,
        isOverdue: undefined,
        keyword: undefined,
      }),
    [update],
  );

  return { filter, activeCount, update, clear };
}
