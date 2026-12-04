import { useParams } from 'react-router-dom';

/** 路由參數 :boardId；不是正整數時回 null。 */
export function useBoardId(): number | null {
  const { boardId } = useParams();
  return boardId && /^[1-9]\d{0,8}$/.test(boardId) ? Number(boardId) : null;
}
