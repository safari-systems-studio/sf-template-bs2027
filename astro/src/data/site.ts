import renderData from 'virtual:sf-render-data';
import type {
  Collection,
  CollectionItem,
  LocalizedText,
  RenderData,
  Section,
} from '@safari-systems-studio/template-engine';
import { findCollection, findItem, localizedText, resolveBinding, resolveHref } from '@safari-systems-studio/template-engine';

/** 模板渲染真源：SiteData + 外部数据源注入的 collections。 */
const data = renderData as RenderData;
export const siteData = data.site;
export const collections = data.collections;

/** 实时读取集合项（dev 投影会原地更新 collections，不能缓存数组引用） */
export function items(id: Collection['id']): CollectionItem[] {
  const collection = findCollection(data, id);
  if (!collection) throw new Error(`Missing collection ${id}`);
  return collection.items;
}

/**
 * grid section 的 collection 绑定解析：
 * - collectionId 指定用哪个集合（缺省回退 fallback）
 * - itemIds 指定显示哪些项及次序（空=全部，按集合原序）
 */
export function resolveCollectionItems<T extends CollectionItem>(
  collectionId: string | undefined,
  itemIds: string[] | undefined,
  fallback: T[],
): T[] {
  if (!collectionId) return fallback;
  const collection = findCollection(data, collectionId);
  if (!collection) return fallback;
  const all = collection.items as T[];
  if (!itemIds?.length) return all;
  return itemIds
    .map((id) => findItem(collection, id))
    .filter((item): item is T => Boolean(item));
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
/** 通用 data 对象路径读取：宿主只保证 Collection 通用形状，字段语义由模板渲染侧决定 */
export function fieldValue(data: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>(
    (o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined),
    data,
  );
}

/** 字段可能是字符串、LocalizedText locale map 或 {{globals.x}} 绑定，统一解析为当前语言文本 */
export function safeText(data: unknown, path: string): string {
  return resolveBinding(siteData, fieldValue(data, path), siteData.globals.locale);
}

/** URL 属性：支持 tel:{{globals.telephone}} 等内嵌绑定 */
export function safeHref(data: unknown, path: string): string {
  const v = fieldValue(data, path);
  return typeof v === 'string' ? resolveHref(siteData, v, siteData.globals.locale) : '';
}

export function safeString(data: unknown, path: string): string | undefined {
  const v = fieldValue(data, path);
  return typeof v === 'string' && v ? v : undefined;
}

export function safeArray(data: unknown, path: string): Record<string, unknown>[] {
  const v = fieldValue(data, path);
  return Array.isArray(v)
    ? v.filter((e): e is Record<string, unknown> => Boolean(e) && typeof e === 'object')
    : [];
}

export function safeList(data: unknown, path: string): string[] {
  const v = fieldValue(data, path);
  if (!Array.isArray(v)) return [];
  return v.map((entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
    ? localizedText(entry as LocalizedText, siteData.globals.locale)
    : String(entry));
}

/** 所有 section 组件共用的唯一 Props 形状；组件用具体 section 类型参数化。 */
export interface SectionProps<T extends Section = Section> {
  pageId: string;
  section: T;
  item?: CollectionItem;
}
