// 稳定 data-field 全路径前缀：与 FieldDef.id 一一对应，禁用数字下标。
export function blockFieldPrefix(pageId: string, sectionId: string, blockId: string): string {
  return `${pageId}.${sectionId}.blocks.${blockId}`;
}

export function layoutFieldPrefix(part: string, blockId: string): string {
  return `layout.${part}.blocks.${blockId}`;
}
