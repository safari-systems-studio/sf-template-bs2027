# sf-template-bs2027

> 本仓现况文档（能力 → 对外接口与用法 → CODE_MAP）。工作原则见工作区根 `../AGENTS.md`；边界、SSOT 与硬规则见 `../docs/BOUNDARIES.md`；产品终态见工作区根 `../AGENTS.md`，技术设计与决策见 `../docs/ENDSTATE.md`、`../docs/DECISIONS.md`。

## 一、本仓能力

SafariFlow 第一个可替换 Astro 模板实现。**仓根即标准 Astro 项目根**：给定 `SiteData` 与扁平 catalog 行（`Detail[]`，`input: Site@2`）输出静态 HTML；宿主固定按引擎契约调用（`pnpm exec astro build`、dist `static`、`data-field`、预览端点 `/__site`）。

- 契约：`id` 为 GitHub repo 名、`name` / `version` 见本仓 `package.json`；`contractVersion: 2.0` / `protocolVersion: edit-bridge@1` / `input: Site@2` 由引擎常量唯一提供
- 依赖：`@safari-systems-studio/template-engine@^12.0.0`（类型、投影、页面机器与对象 id 读写原语的唯一真源）

## 二、对外接口与用法

模板不导出 JS API；对外契约是 Astro 构建命令 + 两个虚拟模块 + `/__site` dev 端点：

```bash
pnpm dev        # PREVIEW=true astro dev --host localhost --port 8789
pnpm typecheck
pnpm test       # 源码门禁 + 调 `pnpm exec astro build --outDir <tmp>` 构建 smoke
```

- `virtual:sf-site: SiteData`、`virtual:sf-catalog: Detail[]`：模板唯一数据入口（dev 由 workspace 投影驱动，构建态由 `SF_RENDER_DATA_FILE` 注入）。
- `GET /__site` 返回只读 `fixtures/` 兜底 SiteData；`POST /__site` 接收 `{ site?, catalog? }` 完整载荷，原地更新内存态并触发 HMR。
- 宿主发布：写临时 `{ site, catalog }`、注入 `SF_RENDER_DATA_FILE`、调 `pnpm exec astro build --outDir <outDir>`，统一 `stripEditorAttributes` 并按最终 HTML 引用从 `fixtures/` 拷贝静态件（另含 `robots.txt`）；模板自身产物保留标准 `data-field`。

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

```astro
---
import type { Section } from '@safari-systems-studio/template-engine';
const { id, pageId, blocks, locale } = Astro.props as Section & { pageId: string; locale: string };
const block = blocks[0];
---
<section data-section={id}><h1 data-field={`${pageId}.${id}.blocks.${block.id}.title`}>{text(block.title, locale)}</h1></section>
```

## 三、CODE_MAP

```text
astro.config.mjs                 # Astro 配置 + 双虚拟模块；dev 端点 GET/POST /__site
src/pages/index.astro            # 根 / 重定向到默认语言 `/${site.globals.locale}/`
src/pages/[lang]/[...page].astro # 语言前置入口：buildStaticPaths + SitePage + PageLayout
src/pages/404.astro              # 复用 PageLayout
src/PageLayout.astro             # 唯一接线层：站点级 HTML 外壳 + <head> + 向 layouts 注入 SiteData 与 locale
src/layouts/                     # TopBar / Header / Footer（纯 props + locale）
src/sections/                    # 13 个 section + index.ts barrel + grid-config.ts（展示字段映射）
src/primitives/                  # Button / ButtonGroup / SectionHeader
src/lib/                         # text.ts（localizedText 取值）+ href.ts（站内链接语言前置）+ field.ts（data-field 全路径前缀）
src/icons/                       # 唯一 SVG 图标字典（iconOf / icons）
src/env.d.ts                     # virtual:sf-site / virtual:sf-catalog 声明为 SiteData / Detail[]
src/styles/global.css、tailwind.config.mjs  # 全局样式与 token 映射（读 fixtures/site.tokens.json）
fixtures/                        # 扁平开发测试数据 + 静态资源（无子目录，`.` 分隔锚点段）
test/contract.test.mjs           # 源码门禁 + 标准 Astro 构建 smoke
```

- `fixtures/` 一行一文件、内容与 Supabase 行 `data` 同构：`site.globals.json` / `site.layout.json` / `site.tokens.json`、`page[.<path.segments>].json`（内容即 `Section[]`，`.` 对应 `/`，`page.json` → `/`）、`item.<code>.json`、`package.<code>.json`、`blog.<code>.<locale>.json`（`_` 为基行）；静态件按逻辑 URL 展平。唯一加载器为 `@safari-systems-studio/template-engine/fixtures` 的 `readFixtures` / `emitReferencedAssets`。
- `src/sections/index.ts` 是「13 个 `code` → 组件」的唯一真源（`satisfies Record<Section['code'], unknown>`）；`SitePage` 对普通 section 传 `{...section, locale, pageId}`，对 detail section 注入 `{...section, detail, locale, pageId}`。
- `src/PageLayout.astro` 只按当前 `locale` 取 `site.globals` + `Astro.url.pathname` 渲染站点级 `<head>`，并把 `SiteData` 与 `locale` 注入 layouts；模板渲染点按当前语言调用 `text(value, locale)`，站内链接走 `hrefOf(href, locale)`。
- Section 与 layout 四区域统一遍历 `blocks: Block[]`（`blocks[0]` 主体、`blocks[1..]` 子内容），无 `cards`；`data-field` 全路径与 workspace 正向派生的字段 id 一一对应，不用数字下标；`<body data-page={pageId}>` 与 `<section data-section={section.id}>` 只作容器锚点；缺值直接报错暴露。

变更路由：section 组件 / `data-field` → 本仓 test + `../safari-flow` `pnpm verify`；契约版本 → 三仓全量验证（属人类独占，须同步主仓 `HOST_CONTRACT`）。
