/// <reference types="astro/client" />

declare module 'virtual:sf-site' {
  const site: import('@safari-systems-studio/sf-data-model').SiteData;
  export default site;
}

declare module 'virtual:sf-catalog' {
  const catalog: import('@safari-systems-studio/sf-data-model').Detail[];
  export default catalog;
}

declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
