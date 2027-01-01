/// <reference types="astro/client" />
// 两个虚拟模块的类型契约：SiteData 与 Row[]；实现由 astro.config.mjs 的 siteDataPlugin 提供。

declare module 'virtual:sf-site' {
  const site: import('@safari-systems-studio/sf-template-engine').SiteData;
  export default site;
}

declare module 'virtual:sf-rows' {
  const rows: import('@safari-systems-studio/sf-template-engine').Row[];
  export default rows;
}

declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
