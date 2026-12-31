// 模板唯一取值口：可翻译字段为 locale map，按当前语言经 localizedText 取文本。
import { localizedText } from '@safari-systems-studio/sf-template-engine';

export function text(value: unknown, locale: string): string {
  return localizedText(value as string | Record<string, string> | null | undefined, locale);
}
