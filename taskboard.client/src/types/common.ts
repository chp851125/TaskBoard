/** 後端分頁回應（Dtos/PagedResult）。page 從 1 起算。 */
export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

/** 後端錯誤格式。errors 只在模型驗證失敗時出現；latest 只在 409 版本衝突時出現。 */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
  latest?: unknown;
}
