import { ErrorAlert } from '../components/ErrorAlert';
import type { Resource } from '../hooks/useResource';
import { ForbiddenPage } from './ForbiddenPage';
import { NotFoundPage } from './NotFoundPage';

/** 頁面主要資料的錯誤：404、403 顯示整頁錯誤，其他顯示可重試的訊息。 */
export function PageError({ resource }: { resource: Resource<unknown> }) {
  const { error, errorStatus, reload } = resource;
  if (error && errorStatus === 404) return <NotFoundPage message={error} />;
  if (error && errorStatus === 403) return <ForbiddenPage message={error} />;
  return <ErrorAlert message={error} onRetry={() => void reload()} />;
}
