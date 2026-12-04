import type { ActivityLogDto } from '../types';

/** 後端寫入的描述以操作者名稱開頭，種子資料的沒有，在此補上。 */
export function describeActivity({ actorName, description }: ActivityLogDto): string {
  return description.startsWith(`${actorName} `) ? description : `${actorName} ${description}`;
}
