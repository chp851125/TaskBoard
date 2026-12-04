import { ErrorPage } from '../components/ErrorPage';

export function ForbiddenPage({ message = '您沒有權限查看這個頁面。' }: { message?: string }) {
  return <ErrorPage title="沒有權限" message={message} />;
}
