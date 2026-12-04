import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getErrorMessage } from '../api/ApiError';

interface State<T> {
  load: (() => Promise<T>) | null;
  data: T | null;
  error: string | null;
  errorStatus: number | null;
}

export interface Resource<T> {
  data: T | null;
  error: string | null;
  /** 錯誤的 HTTP 狀態；用來判斷是否顯示 404、無權限頁。 */
  errorStatus: number | null;
  /** 首次載入或換了 load 時為 true；reload 期間保留舊資料，不算載入中。 */
  loading: boolean;
  reload: () => Promise<void>;
}

/**
 * 掛載時與 load 改變時抓資料。load 必須是穩定的參考（模組層函式或 useCallback）。
 * revision 改變時在背景重抓（等同 reload，保留舊資料）。
 */
export function useResource<T>(load: () => Promise<T>, revision?: unknown): Resource<T> {
  const [state, setState] = useState<State<T>>({
    load: null,
    data: null,
    error: null,
    errorStatus: null,
  });
  // 只採用最後一次請求的結果。
  const latest = useRef(0);

  const reload = useCallback(() => {
    const id = ++latest.current;
    return load().then(
      (data) => {
        if (id === latest.current) setState({ load, data, error: null, errorStatus: null });
      },
      (error: unknown) => {
        if (id !== latest.current) return;
        // 已經看不到（403、404）就丟掉舊資料；其他錯誤保留畫面。
        const status = error instanceof ApiError ? error.status : null;
        const lost = status === 403 || status === 404;
        setState((previous) => ({
          load,
          data: !lost && previous.load === load ? previous.data : null,
          error: getErrorMessage(error),
          errorStatus: status,
        }));
      },
    );
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload, revision]);

  const current = state.load === load;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    errorStatus: current ? state.errorStatus : null,
    loading: !current,
    reload,
  };
}
