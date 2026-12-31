// 站内逻辑路径加当前 BCP-47 语言前置；外链、锚点、静态资源与已带语言前缀的路径原样返回。
import { localeKeySchema } from '@safari-systems-studio/sf-template-engine';

const STATIC_EXT = /\.(?:jpg|jpeg|png|svg|gif|webp|mp4|css|js|txt|ico|json)$/i;

export function hrefOf(href: unknown, locale: string): string | undefined {
  if (typeof href !== 'string') return undefined;
  if (!href.startsWith('/') || href.startsWith('//') || STATIC_EXT.test(href)) return href;
  const [, first = ''] = href.split('/');
  if (localeKeySchema.safeParse(first).success) return href;
  return href === '/' ? `/${locale}/` : `/${locale}${href}`;
}
