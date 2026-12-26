import collections from 'virtual:sf-collections';
import type { DetailRef } from '@safari-systems-studio/template-engine';

/** 详情页按 URL slug 优先、ref.itemId 兜底解析唯一集合项 */
export function resolveRefItem(ref: DetailRef, slug?: string) {
  const collection = collections.find((c) => c.id === ref.collectionId);
  const item = (slug && collection?.items.find((i) => i.id === slug))
    || collection?.items.find((i) => i.id === ref.itemId);
  if (!item) throw new Error(`Missing detail item ${ref.collectionId}/${slug ?? ref.itemId}`);
  return item;
}
