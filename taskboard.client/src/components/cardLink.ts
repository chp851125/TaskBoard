import type { OverviewCardDto } from '../types';

/** 前往卡片所在看板並開啟卡片面板。 */
export function cardLink(card: Pick<OverviewCardDto, 'id' | 'boardId'>): string {
  return `/boards/${card.boardId}?card=${card.id}`;
}
