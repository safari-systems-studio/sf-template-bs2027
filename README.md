# @safari-systems-studio/sf-template-bs2027

## 一、定位

`@safari-systems-studio/sf-template-bs2027@0.3.0`，SafariFlow 第一个可替换 Astro 模板实现（私有），仓根即标准 Astro 项目根，不导出 JS API。对外契约：Astro 构建命令、两个虚拟模块 `virtual:sf-site` / `virtual:sf-catalog` 与 dev 端点 `/__site`。共享核：`@safari-systems-studio/sf-template-engine`（`/astro` 页面机器、`/fixtures` 加载器与 `sf-data-model` 契约透传；模板不直连 `sf-data-model`）。

## 二、分层

模板实现层：给定投影后的 `SiteData` 与扁平 catalog 行输出静态 HTML；宿主按引擎契约调用（`pnpm exec astro build`、dist `static`、`data-field`、预览端点 `/__site`）。模板源码零编辑桥接、零环境判断、零业务字段 schema；`contractVersion: 3.0` / `protocolVersion: edit-bridge@1` / `input: Site@3` 由引擎常量提供。

## 三、不变量

- 唯一数据入口 `virtual:sf-site: SiteData` / `virtual:sf-catalog: Detail[]`；构建态须注入 `SF_RENDER_DATA_FILE`（缺失抛错），dev 由 `fixtures/` 兜底经 `projectForTemplate` 投影一次，`POST /__site` 只更新内存态不写 `fixtures/`。
- 模板源码禁编辑桥接词、环境判断与业务字段 schema；`data-field` 是 `FieldPath` 字符串形态（对象 id 全路径、无虚拟 `blocks` 段与数字下标，含 `globals.*` / `item.*` 根），与 `EditableField.id` 一一对应；`<body data-page={pageId}>` 与 `<section data-section={section.id}>` 只作容器锚点；缺值直接报错暴露。
- `sections` 是 13 个 `code` → 组件唯一映射（`satisfies Record<Section['code'], unknown>`）；普通 section 收 `{ ...section, locale, pageId }`，detail section 注入 `{ ...section, detail, locale, pageId }`；Section 与 layout 四区域统一遍历 `blocks: Block[]`（`[0]` 主体、`[1..]` 子内容），无 `cards`。
- 站点级 `<head>` 仅按当前 `locale` 取 `site.globals` 生成，标题与描述站点级统一、canonical 跟随当前 URL；渲染点按语言调用 `text(value, locale)`，站内链接走 `hrefOf(href, locale)`（外链、锚点、静态资源与已带语言前缀原样）。
- Tailwind 品牌色与字体从 `fixtures/site.tokens.json` 的 W3C `$value` 派生；`@fontsource` 自托管字体，不请求 CDN。
- 扁平 `fixtures/` 无子目录、`.` 分隔锚点段，JSON 内容即行 `data`；唯一加载器为 `@safari-systems-studio/sf-template-engine/fixtures` 的 `readFixtures` / `emitReferencedAssets`。

## 四、接口

- 构建与 dev 命令：`pnpm exec astro build --outDir <outDir>`（须 `SF_RENDER_DATA_FILE`，产物保留标准 `data-field`）、`pnpm dev`（`PREVIEW=true`，端口 8789）、`pnpm typecheck`、`pnpm test`
- `virtual:sf-site` / `virtual:sf-catalog`：默认导出 `SiteData` / `Detail[]`（类型见 `src/env.d.ts`）
- `/__site`：`GET` 返回只读 `fixtures/` 兜底 `SiteData`、`POST` 收 `{ site?, catalog? }` 全量载荷（Zod 校验失败 400，成功原地更新内存态并触发 HMR）、`OPTIONS` 204、其余 405
- `src/sections/index.ts`：`sections`（13 个 code → 组件，供 `SitePage` 分发）；`src/lib/*`：`text` / `hrefOf`（模板内部原语）；`data-field` 前缀函数由引擎 `/astro` 契约提供，路径语法真源在 `sf-data-model`

## 五、门禁

`pnpm verify`：`test/contract.test.mjs` 守源码零编辑桥接/零下标 `data-field`/零业务字段 schema，并调 `pnpm exec astro build --outDir <tmp>` 做构建 smoke（路由、SEO、`data-field`、fixtures JSON 不泄漏）。

## 六、CODE_MAP

```text
astro.config.mjs                 Astro 配置 + 双虚拟模块；dev 端点 GET/POST /__site（L1 全景）
tailwind.config.mjs              Tailwind 主题映射，从 fixtures/site.tokens.json 派生
src/                           //模板源码根目录
├── PageLayout.astro             站点级 HTML 外壳与 SEO，向 layouts 注入 SiteData / locale
├── env.d.ts                     virtual:sf-site / virtual:sf-catalog 类型声明
├── icons/                     //SVG 图标字典
│   └── index.ts                 icons / iconOf，未知图标抛错
├── layouts/                   //站点级布局组件（纯 props + locale）
│   ├── Footer.astro             页脚、卡片行与版权链接
│   ├── Header.astro             主导航与末项 CTA
│   └── TopBar.astro             顶部公告、WhatsApp 与快捷链接
├── lib/                       //模板公共取值原语
│   ├── href.ts                  站内链接语言前置 hrefOf
│   └── text.ts                  locale map 取值 text
├── pages/                     //Astro 路由入口
│   ├── 404.astro                404 页，复用 PageLayout
│   ├── [lang]/                //语言前置路由目录
│   │   └── [...page].astro      buildStaticPaths + SitePage + PageLayout
│   └── index.astro              根路由重定向到默认 locale
├── primitives/                //展示原语
│   ├── Button.astro             按钮：有 href 渲染 <a>，否则 <button>
│   ├── ButtonGroup.astro        按 links 渲染按钮组与 data-field
│   └── SectionHeader.astro      区块标题与可选 CTA
├── sections/                  //13 个 section 组件与展示映射
│   ├── AboutTestimonial.astro   testimonialStats 区块
│   ├── BlogDetail.astro         blog 详情区块（item.blogs.*）
│   ├── BlogGrid.astro           blogGrid 区块，委托 CollectionGrid
│   ├── CTASection.astro         cta 区块
│   ├── CollectionGrid.astro     集合网格通用实现
│   ├── DestinationDetail.astro  destination 详情区块（item.destinations.*）
│   ├── DestinationGrid.astro    destinationGrid 区块，委托 CollectionGrid
│   ├── Hero.astro               Hero 文案与按钮组，供 heroText / heroMedia 复用
│   ├── HeroMedia.astro          heroMedia 区块（含视频）
│   ├── HeroText.astro           heroText 区块
│   ├── PackageDetail.astro      package 详情区块（item.packages.*）
│   ├── PackageGrid.astro        packageGrid 区块，委托 CollectionGrid
│   ├── RatingStats.astro        ratingStats 区块
│   ├── RichText.astro           richText 区块
│   ├── ValueProps.astro         valueProps 区块（主体块 + 图标卡片）
│   ├── grid-config.ts           实体组名 → 卡片字段映射 GRID_CONFIG
│   └── index.ts                 13 个 section code → 组件唯一映射
└── styles/                    //全局样式
    └── global.css               自托管字体、Tailwind 基础层与 .section-pad
```
