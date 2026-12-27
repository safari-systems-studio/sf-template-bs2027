# sf-template-bs2027

SafariFlow 第一个可替换 Astro 模板实现。**仓根即标准 Astro 项目根**：给定 `SiteData` 与扁平 catalog 行（`Detail[]`，`input: Site@2`）输出静态 HTML；宿主固定按引擎契约调用（`pnpm exec astro build`、dist `static`、`data-field`、预览端点 `/__site`），不 import 本仓源码、不读模板清单。本文件是本仓唯一文档真源（工作原则见 `AGENTS.md`；产品终态与已锁定决策见 `../sf/_doc/ENDSTATE.md`、`../sf/_doc/DECISIONS.md`）。

- 契约：`id` 为 GitHub repo 名、`name` / `version` 见本仓 `package.json`；`contractVersion: 2.0` / `protocolVersion: edit-bridge@1` / `input: Site@2` 由引擎常量唯一提供，构建命令固定 `pnpm exec astro build`
- 依赖：`@safari-systems-studio/template-engine@^11.0.0`（类型、投影、页面机器与对象 id 读写原语的唯一真源）

## 终态与边界

模板是呈现契约，数据是租户资产：换模板不改变数据归属，本仓不塑造数据契约。

- **职责**：标准 Astro 项目 + `virtual:sf-site` / `virtual:sf-catalog` 唯一数据入口；13 个 section 与 layout 四区域以 `blocks: Block[]`（`[0]` 主体、`[1..]` 子块）为唯一内容结构、直接渲染、不做 `undefined` 兜底；呈现文案（`xxxTitle` / `emptyState` / `ctaLabel` / `fallback`）归模板常量。
- **禁区**：不引入编辑桥接、运行时 `PREVIEW` 判断、业务字段 schema、Zod 校验、i18n 回退链、bus / Supabase 直连；不重建 `astro/` 嵌套、宿主侧构建适配层或 `data-field` 重复剥离（归 `../sf/apps/builder/src/index.mjs`）。
- **演进**：按引擎契约扩展页面/视觉；模板能力由 `fixtures/` 与 `SiteData` 推导，不设 `manifest` / `capabilities`；新字段先进 `sf-template-engine`，不在模板另立平行契约或 `*Props` 类型。

## 目录与真源索引

```text
astro.config.mjs          # Astro 配置 + 双虚拟模块；dev 端点 GET/POST /__site
src/pages/index.astro     # 根 / 重定向到默认语言 `/${site.globals.locale}/`
src/pages/[lang]/[...page].astro # 语言前置入口：buildStaticPaths + SitePage + PageLayout
src/pages/404.astro       # 复用 PageLayout
src/PageLayout.astro      # 唯一接线层：站点级 HTML 外壳 + <head> + 向 layouts 注入 SiteData 与 locale
src/layouts/              # TopBar / Header / Footer（纯 props + locale）
src/sections/             # 13 个 section + index.ts barrel + grid-config.ts（展示字段映射）
src/primitives/           # Button / ButtonGroup / SectionHeader（primitive）
src/lib/                  # text.ts（localizedText 取值）+ href.ts（站内链接语言前置）+ field.ts（data-field 全路径前缀）
src/icons/                # 唯一 SVG 图标字典（iconOf / icons）
src/env.d.ts              # virtual:sf-site / virtual:sf-catalog 声明为 SiteData / Detail[]
src/styles/global.css、tailwind.config.mjs  # 全局样式与 token 映射（读 fixtures/site.tokens.json）
fixtures/                 # 扁平开发测试数据 + 静态资源（无子目录，`.` 分隔锚点段）
test/contract.test.mjs    # 源码门禁 + 标准 Astro 构建 smoke
```

`fixtures/` 一行一文件、内容与 Supabase 行 `data` 同构：`site.globals.json` / `site.layout.json` / `site.tokens.json`、`page[.<path.segments>].json`（内容即 `Section[]`，`.` 对应 `/`，`page.json` → `/`）、`item.<code>.json`、`package.<code>.json`、`blog.<code>.<locale>.json`（`_` 为基行）；静态件按逻辑 URL 展平，如 `/images/photos/hero.jpg` → `images.photos.hero.jpg`、`/favicon.svg` → `favicon.svg`、`/robots.txt` → `robots.txt`。唯一加载器为 `@safari-systems-studio/template-engine/fixtures` 的 `readFixtures` / `emitReferencedAssets`，按模板传入的实体 kind ↔ 文件前缀映射产出扁平 catalog 行（自带 `id` / `code` / `kind`）。

## 接线与组件约定

`src/pages/[lang]/[...page].astro` 只有 11 行：BCP-47 语言前置路由与 section 分派来自引擎 `/astro`（原始 `.astro` 源码由本模板自身的 Astro 编译器编译，兼容不同 Astro 主版本）。

```astro
---
import site from 'virtual:sf-site';
import catalog from 'virtual:sf-catalog';
import { buildStaticPaths } from '@safari-systems-studio/template-engine/astro';
import SitePage from '@safari-systems-studio/template-engine/astro/SitePage.astro';
import PageLayout from '../../PageLayout.astro';
import { sections } from '../../sections/index.ts';

export const getStaticPaths = () => buildStaticPaths(site, catalog);
---
<PageLayout {...Astro.props}>
  <SitePage site={site} sections={sections} pageId={Astro.props.pageId} locale={Astro.props.locale} detail={Astro.props.detail} />
</PageLayout>
```

- `src/sections/index.ts` 是「13 个 `code` → 组件」的唯一真源（`satisfies Record<Section['code'], unknown>`）；`SitePage` 对普通 section 传 `{...section, locale, pageId}`，对 detail section 注入 `{...section, detail, locale, pageId}`。
- `src/PageLayout.astro` 只按当前 `locale` 取 `site.globals` + `Astro.url.pathname` 渲染站点级 `<head>`（无单页 SEO 覆盖），并把 `SiteData` 与 `locale` 注入 layouts。模板渲染点按当前语言调用 `text(value, locale)`（`localizedText` 薄封装），站内链接走 `hrefOf(href, locale)` 前缀化。
- Section 与 layout 四区域统一遍历 `blocks: Block[]`（`blocks[0]` 主体、`blocks[1..]` 子内容），无 `cards`；`data-field` 与引擎 `FieldDef.id` 一一对应（全路径 `...blocks.<blockId>.<prop>`），容器锚点用 `data-page` / `data-section`；`globals.*` / `item.*` 为只读展示锚点。detail section 的 `code` 与 catalog 行 `kind` 同名，组件以 `Section & { detail?: Detail; locale: string; pageId: string }` 直接解构 catalog 字段；grid 显示项次序由 `itemIds` 按行 `id` 大小写不敏感驱动；缺值直接报错暴露。

```astro
---
import type { Section } from '@safari-systems-studio/template-engine';
const { id, pageId, blocks, locale } = Astro.props as Section & { pageId: string; locale: string };
const block = blocks[0];
---
<section data-section={id}><h1 data-field={`${pageId}.${id}.blocks.${block.id}.title`}>{text(block.title, locale)}</h1></section>
```

- **`data-field` 全路径**：与 workspace 从 `SiteData` 正向派生的字段 id 一致（`<pageId>.<sectionId>.blocks.<blockId>.<prop...>` / `layout.<part>.blocks.<blockId>.<prop...>`），不用数字下标；`<body data-page={pageId}>` 与 `<section data-section={section.id}>` 只作容器锚点。
- dev 期 `PREVIEW=true`，由 workspace 投影驱动 `__site`（载荷 `{ site?, catalog? }`，`site` 为完整 `SiteData`，整体替换，无兜底合并）；可消费字段由 workspace 按 `blockSchema` 与 `SiteData` 正向派生。

## 构建与验证

```bash
pnpm dev         # PREVIEW=true astro dev --host localhost --port 8789
pnpm typecheck
pnpm test        # 源码门禁 + 调 `pnpm exec astro build --outDir <tmp>` 构建 smoke
```

宿主发布时写临时 `{ site, catalog }`、注入 `SF_RENDER_DATA_FILE`、调 `pnpm exec astro build --outDir <outDir>`，统一 `stripEditorAttributes` 并按最终 HTML 引用从 `fixtures/` 拷贝静态件（另含 `robots.txt`）；未引用的测试图不进 dist，`fixtures/*.json` 永不进 dist。模板自身产物**保留**标准 `data-field`。

变更路由：section 组件 / `data-field` → 本仓 test + `sf` `pnpm verify`；契约版本 → 三仓全量验证（属人类独占，须同步主仓 `HOST_CONTRACT`）。
