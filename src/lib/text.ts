// 模板唯一取值口：可翻译字段为 locale map，按当前语言经 i18nStringOf 取文本。
import { i18nStringOf } from '@safari-systems-studio/sf-template-engine';

export function text(value: unknown, locale: string): string {
  return i18nStringOf(value as string | Record<string, string> | null | undefined, locale);
}
