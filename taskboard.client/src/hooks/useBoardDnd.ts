import type { DragStart, DragUpdate, DropResult, ResponderProvided } from '@hello-pangea/dnd';
import { useState } from 'react';
import { cardsApi } from '../api/cardsApi';
import type { CardDto } from '../types';
import { useAction } from './useAction';

/** 放開後先顯示的結果；base 是它所依據的伺服器資料，重抓到新資料即失效。 */
interface Optimistic {
  base: CardDto[];
  cards: CardDto[];
}

/** 把卡片放到目標欄的第 index 個位置（不含自己），並重排該欄的 order。 */
function applyMove(cards: CardDto[], card: CardDto, columnId: number, index: number): CardDto[] {
  const target = cards
    .filter((c) => c.columnId === columnId && c.id !== card.id)
    .sort((a, b) => a.order - b.order);
  target.splice(index, 0, { ...card, columnId });
  const moved = new Map(target.map((c, order) => [c.id, { ...c, order }]));
  return cards.map((c) => moved.get(c.id) ?? c);
}

interface Options {
  boardId: number;
  /** 看板上的全部未封存卡片（伺服器資料）。 */
  cards: CardDto[];
  reload: () => Promise<void>;
}

/** 看板的卡片拖曳：樂觀更新、呼叫移動 API（B5、B10），失敗回復原位並提供後端訊息。 */
export function useBoardDnd({ boardId, cards, reload }: Options) {
  const [optimistic, setOptimistic] = useState<Optimistic | null>(null);
  // busy 期間（含重抓）不可再拖曳，否則會帶到舊的 version。
  const { busy, error, run, clearError } = useAction();

  const shown = optimistic?.base === cards ? optimistic.cards : cards;

  // 拖曳中不可增減看板上方的內容（例如清掉錯誤訊息），否則套件量好的位置會失準；舊訊息在下次移動時由 run 清除。
  function onDragStart(_start: DragStart, provided: ResponderProvided) {
    provided.announce('已拿起卡片。');
  }

  function onDragUpdate(update: DragUpdate, provided: ResponderProvided) {
    provided.announce(
      update.destination ? `移到第 ${update.destination.index + 1} 個位置。` : '目前不在任何欄位上。',
    );
  }

  function onDragEnd({ source, destination, draggableId, reason }: DropResult, provided: ResponderProvided) {
    const card = shown.find((c) => String(c.id) === draggableId);
    const unmoved =
      !destination ||
      (destination.droppableId === source.droppableId && destination.index === source.index);
    if (reason === 'CANCEL' || !card || unmoved) {
      provided.announce('卡片留在原位。');
      return;
    }
    provided.announce('已放下卡片。');

    const targetColumnId = Number(destination.droppableId);
    const targetIndex = destination.index;
    setOptimistic({ base: cards, cards: applyMove(shown, card, targetColumnId, targetIndex) });
    void run(async () => {
      try {
        await cardsApi.move(boardId, card.id, { version: card.version, targetColumnId, targetIndex });
      } catch (e) {
        setOptimistic(null);
        // 例如版本衝突或權限已變更：抓回目前的狀態。
        await reload();
        throw e;
      }
      await reload();
    });
  }

  return {
    cards: shown,
    moving: busy,
    error,
    clearError,
    handlers: { onDragStart, onDragUpdate, onDragEnd },
  };
}
