import { ErrorPage } from '../components/ErrorPage';

export function NotFoundPage({ message = '網址可能有誤，或內容已被刪除。' }: { message?: string }) {
  return <ErrorPage title="找不到這個頁面" message={message} />;
}
