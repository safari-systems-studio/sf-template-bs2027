/// <reference types="astro/client" />

declare module 'virtual:sf-site' {
  const site: import('@safari-systems-studio/template-engine').Site;
  export default site;
}

declare module 'virtual:sf-collections' {
  const collections: import('@safari-systems-studio/template-engine').Collection[];
  export default collections;
}

declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
