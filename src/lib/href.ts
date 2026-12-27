/** 站内逻辑路径 → 当前 BCP-47 语言前置路径；外部链接、锚点与静态资源原样 */
import { localeKeySchema } from '@safari-systems-studio/template-engine';

const STATIC_EXT = /\.(?:jpg|jpeg|png|svg|gif|webp|mp4|css|js|txt|ico|json)$/i;

export function hrefOf(href: unknown, locale: string): string | undefined {
  if (typeof href !== 'string') return undefined;
  if (!href.startsWith('/') || href.startsWith('//') || STATIC_EXT.test(href)) return href;
  const [, first = ''] = href.split('/');
  if (localeKeySchema.safeParse(first).success) return href;
  return href === '/' ? `/${locale}/` : `/${locale}${href}`;
}
