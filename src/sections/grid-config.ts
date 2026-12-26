/** 本模板展示配置：collectionId → 字段映射（切换 collection 时按实际数据源选配置） */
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
