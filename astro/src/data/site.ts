import renderData from 'virtual:sf-render-data';
import type { Collection, CollectionItem, RenderData, Section } from '@safari-systems-studio/template-engine';

/**
 * 模板渲染真源：宿主已把 locale map 与 {{globals.x}} 解析为纯文本，
 * 模板组件直接读属性，不做 i18n / 绑定 / 类型兜底解析。
 */
const data = renderData as RenderData;
export const siteData = data.site;
export const collections = data.collections;

/** 实时读取集合项（dev 投影会原地更新 collections，不能缓存数组引用） */
export function items(id: Collection['id']): CollectionItem[] {
  const collection = collections.find((c) => c.id === id);
  if (!collection) throw new Error(`Missing collection ${id}`);
  return collection.items;
}

/** grid section 的 collection 绑定解析：collectionId 指定集合，itemIds 指定显示项及次序 */
export function resolveCollectionItems<T extends CollectionItem>(
  collectionId: string | undefined,
  itemIds: string[] | undefined,
  fallback: T[],
): T[] {
  if (!collectionId) return fallback;
  const all = items(collectionId) as T[];
  if (!itemIds?.length) return all;
  return itemIds
    .map((id) => all.find((i) => i.id === id))
    .filter((i): i is T => Boolean(i));
}

/** 通用 grid 渲染配置：collectionId → 字段映射（切换 collection 时按实际数据源选配置） */
export interface GridItemConfig {
  hrefPrefix: string;
  imageField: string;
  titleField: string;
  subtitleField?: string;
  overlineField?: string;
  metaFields?: { field: string; style: 'gold' | 'dark' }[];
  layout: 'overlay' | 'card';
}
export const GRID_CONFIG: Record<string, GridItemConfig> = {
  destinations: {
    hrefPrefix: '/destinations', imageField: 'cardImage', titleField: 'name',
    subtitleField: 'tagline', overlineField: 'location', layout: 'overlay',
  },
  packages: {
    hrefPrefix: '/packages', imageField: 'cardImage', titleField: 'title',
    subtitleField: 'tagline', overlineField: 'duration',
    metaFields: [{ field: 'price', style: 'dark' }], layout: 'card',
  },
  blogs: {
    hrefPrefix: '/blog', imageField: 'coverImage', titleField: 'title',
    subtitleField: 'excerpt', layout: 'card',
  },
};

/** 所有 section 组件共用的唯一 Props 形状；组件用具体 section 类型参数化。 */
export interface SectionProps<T extends Section = Section> {
  pageId: string;
  section: T;
  item?: CollectionItem;
}
