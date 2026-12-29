// 本模板展示配置：实体组名 → 卡片字段映射；未知分组由 CollectionGrid 用通用 card 兜底。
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
  destination: {
    hrefPrefix: '/destinations', imageField: 'cardImage', titleField: 'name',
    subtitleField: 'tagline', overlineField: 'location', layout: 'overlay',
  },
  package: {
    hrefPrefix: '/packages', imageField: 'cardImage', titleField: 'title',
    subtitleField: 'tagline', overlineField: 'duration',
    metaFields: [{ field: 'price', style: 'dark' }], layout: 'card',
  },
  blog: {
    hrefPrefix: '/blog', imageField: 'coverImage', titleField: 'title',
    subtitleField: 'excerpt', layout: 'card',
  },
};
