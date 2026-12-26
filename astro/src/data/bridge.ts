/** 编辑桥接：preview 模式输出 data-field，发布模式输出空对象 */
import { sectionFieldId, type Section } from '@safari-systems-studio/template-engine';

const preview = import.meta.env.PREVIEW === 'true';

export function isPreview(): boolean {
  return preview;
}

export function getFieldAttrs(id: string): Record<string, string> {
  // 无有效前缀时不输出标记，避免生成 .title 这类孤儿 fieldId
  if (!id || id.startsWith('.')) return {};
  return preview ? { 'data-field': id, 'data-slot': id } : {};
}

/**
 * section 字段绑定：共享契约 sectionFieldId 生成稳定标记。
 * 顶层字段 → <pageId>.<sectionId>.<FieldId>
 * 数组项字段 → <pageId>.<sectionId>.<ItemId>.<FieldId>（prop 仍传数据下标路径，如 cards.0.title）
 */
export function sectionFieldAttrs(
  pageId: string,
  section: Section,
  prop: string,
): Record<string, string> {
  if (!pageId || !section.id) throw new Error('section field requires pageId and section.id');
  return getFieldAttrs(sectionFieldId(pageId, section, prop));
}
