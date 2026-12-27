/** 模板唯一取值口：SiteData 可翻译字段是 locale map，渲染点按当前语言取文本 */
import { localizedText } from '@safari-systems-studio/template-engine';

export function text(value: unknown, locale: string): string {
  return localizedText(value as string | Record<string, string> | null | undefined, locale);
}
