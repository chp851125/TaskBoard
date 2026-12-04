import type { BoardDetailDto } from '../../types';

export interface ManagePanelProps {
  board: BoardDetailDto;
  /** 寫入後重新抓看板資料。 */
  onChanged: () => Promise<void>;
}
