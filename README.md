# sf-template-bs2027

SafariFlow 第一个可替换 Astro 模板实现。**仓根即标准 Astro 项目根**：给定已投影 `RenderData@2` 输出静态 HTML；宿主只按 `template.manifest.json` 调用，不 import 本仓源码。本文件是本仓唯一文档真源（工作原则见 `AGENTS.md`；产品终态与已锁定决策见 `../sf/_doc/ENDSTATE.md`、`../sf/_doc/DECISIONS.md`）。

- 契约：`contractVersion: 2.0` / `protocolVersion: edit-bridge@1` / `input: RenderData@2` / `commands.build: pnpm exec astro build`
- 依赖：`@safari-systems-studio/template-engine@^5.1.0`（类型与 `fieldId` 等原语的唯一真源）

## 终态与边界

模板是呈现契约，数据是租户资产：换模板不改变数据归属，本仓不塑造数据契约。

- **职责**：标准 Astro 项目 + `virtual:sf-render-data` 唯一数据入口；13 个 section 组件扁平解构 `SectionProps`、直接渲染、不做 `undefined` 兜底；`data-field` 用对象稳定 id 与字段名，禁止下标；呈现文案（`xxxTitle` / `emptyState` / `ctaLabel` / `fallback`）归模板常量。
- **禁区**：不引入编辑桥接、运行时 `PREVIEW` 判断、业务字段 schema、Zod 校验、i18n 回退链、bus / Supabase 直连；不重建 `astro/` 嵌套、宿主侧构建适配层或 `data-field` 重复剥离（均归 `../sf/apps/builder/src/index.mjs`）。
- **演进**：按引擎契约与 manifest 能力声明扩展页面/视觉；新字段先进 `sf-template-engine`，不在模板另立平行契约。

## 目录与真源索引

```text
astro.config.mjs          # Astro 配置 + virtual:sf-render-data；dev 端点 GET/POST /__site、GET /__capabilities
src/pages/                # [...page].astro 分派、404.astro（固定路由不参与编辑）
src/components/sections/  # 13 个 section 组件 + CollectionGrid.astro（三个 grid 共用）
src/components/{layout,shared}/
src/data/site.ts          # GRID_CONFIG / resolveCollectionItems（按实际 collectionId 映射）
src/styles/global.css、tailwind.config.mjs  # 全局样式与 token 映射（读 fixtures/site.tokens.json）
fixtures/                 # 扁平兜底数据 + 静态资源（无子目录，`.` 分隔锚点段）
template.manifest.json    # 宿主唯一调用契约（版本门禁 + 构建命令 + bindable）
test/contract.test.mjs    # 模板门禁与构建 smoke
```

`fixtures/` 一行一文件、内容与 Supabase 行 `data` 同构：`site.globals.json` / `site.layout.json` / `site.tokens.json`、`page.<code>.json`、`item.<code>.json`、`package.<code>.json`、`blog.<code>.<locale>.json`（`_` 为基行）；图片视频按逻辑 URL 展平，如 `/images/photos/hero.jpg` → `images.photos.hero.jpg`、`/favicon.svg` → `favicon.svg`、`/robots.txt` → `robots.txt`。唯一加载器为 `@safari-systems-studio/template-engine/fixtures` 的 `readFixtures` / `emitReferencedAssets`。

## 开发约定

`src/pages/[...page].astro` 把 section 字段平铺进 props：`<Component {...section} pageId={pageId} item={item} />`。

```astro
---
import type { SectionProps } from '@safari-systems-studio/template-engine';
const { pageId, id, eyebrow, title, body, links, video } = Astro.props as SectionProps;
---
<h1 data-field={`${pageId}.${id}.title`}>{title}</h1>
```

缺值直接报错暴露；detail 三类用 `PackageDetailProps` / `DestinationDetailProps` / `BlogDetailProps`。build 期宿主注入 `SF_RENDER_DATA_FILE`；dev 期 `PREVIEW=true`，由 workspace 投影驱动 `__site` 与 `__capabilities`（后者仅声明 `bindable`，可消费字段唯一真源为引擎 `deriveFields`）。

## 构建与验证

```bash
pnpm dev         # PREVIEW=true astro dev --host localhost --port 8789
pnpm typecheck
pnpm test        # 源码门禁 + 按 manifest 调 `pnpm exec astro build --outDir <tmp>` 构建 smoke
```

宿主发布时写临时 RenderData、注入 `SF_RENDER_DATA_FILE`、按 manifest 调 `pnpm exec astro build --outDir <outDir>`，统一 `stripEditorAttributes` 并按最终 HTML 引用从 `fixtures/` 拷贝静态件（另含 `robots.txt`）；未引用的兜底图不进 dist，`fixtures/*.json` 永不进 dist。模板自身产物**保留**标准 `data-field`。

变更路由：section 组件 / `data-field` → 本仓 test + `sf` `pnpm verify`；manifest / 契约版本 → 三仓全量验证（属人类独占，须同步主仓 `HOST_CONTRACT`）。
