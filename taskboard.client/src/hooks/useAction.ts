import { useCallback, useRef, useState } from 'react';
import { ApiError, getErrorMessage } from '../api/ApiError';

/** 寫入操作的忙碌與錯誤狀態。run 回傳是否成功；進行中再次呼叫會直接忽略（回 false），避免重複送出。 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  // busy 要等重新繪製才生效，同一瞬間的連續觸發靠 ref 擋下。
  const running = useRef(false);

  const run = useCallback(async (action: () => Promise<unknown>) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await action();
      return true;
    } catch (e) {
      setError(getErrorMessage(e));
      if (e instanceof ApiError) setFieldErrors(e.fieldErrors);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  return { busy, error, fieldErrors, run, clearError };
}
