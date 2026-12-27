/** 稳定 data-field 全路径前缀：与引擎 FieldDef.id 一一对应 */
export function blockFieldPrefix(pageId: string, sectionId: string, blockId: string): string {
  return `${pageId}.${sectionId}.blocks.${blockId}`;
}

export function layoutFieldPrefix(part: string, blockId: string): string {
  return `layout.${part}.blocks.${blockId}`;
}
