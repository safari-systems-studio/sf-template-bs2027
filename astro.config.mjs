// SafariFlow 模板仓 Astro 项目入口（L1）：给定 SiteData 与扁平 catalog 行输出静态站点，不导出 JS API。
// 唯一数据入口 virtual:sf-site / virtual:sf-catalog：构建态由 SF_RENDER_DATA_FILE 注入，dev 由 fixtures/ 兜底与 POST /__site 内存覆盖。
// 模板组件零编辑桥接、零环境判断；PREVIEW 只控制本配置的 dev 注入与虚拟模块代理。
import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { z, siteDataSchema, projectForTemplate } from "@safari-systems-studio/sf-template-engine";
import { readFixtures } from "@safari-systems-studio/sf-template-engine/fixtures";
import { readFileSync } from "node:fs";

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const MIME = { ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".txt": "text/plain" };

const preview = process.env.PREVIEW === "true";
const tailwindConfig = fileURLToPath(new URL("./tailwind.config.mjs", import.meta.url));
const fixtureDir = fileURLToPath(new URL("./fixtures/", import.meta.url));
/** 模板开发测试数据字典：行内 kind ↔ 扁平文件前缀的映射归模板仓 */
const FIXTURE_ROWS = [
  { kind: "destination", prefix: "item" },
  { kind: "package", prefix: "package" },
  { kind: "blog", prefix: "blog" },
];
/** 模板开发测试 catalog 行（只读 fixtures）：workspace 投影到达前供 dev 预览，模板仓不直连 Supabase */
async function loadCatalog() {
  return readFixtures(fixtureDir, FIXTURE_ROWS).catalog;
}
const SITE_VIRTUAL_ID = "\0virtual:sf-site";
const CATALOG_VIRTUAL_ID = "\0virtual:sf-catalog";

/** 模板开发测试 SiteData：fixtures 只读，workspace 永不写入 */
function readSite() {
  return readFixtures(fixtureDir).site;
}

/** workspace 投影的完整 SiteData 与 catalog 行（内存态，仅 dev 预览；不落盘到 fixtures） */
let currentSite = null;
let currentCatalog = null;

async function readTemplateData() {
  const file = process.env.SF_RENDER_DATA_FILE;
  if (file) return readJson(file);
  if (!preview) throw new Error('build requires SF_RENDER_DATA_FILE; dev uses catalog projection');
  // 边界校验一次，之后纯投影给模板，模板渲染点按语言取值
  return projectForTemplate(
    siteDataSchema.parse(currentSite ?? readSite()),
    currentCatalog ?? await loadCatalog(),
  );
}

/** 发布构建用静态 JSON；dev 用 Proxy 指向 globalThis 上的可变引用，override 更新后所有读取方即时可见。 */
const virtualModule = (key) => preview
  ? `export default globalThis.__SF_TEMPLATE_DATA.${key};`
  : null; // build 走 SF_RENDER_DATA_FILE，在 load() 中读取

/**
 * Site 与 catalog 两个虚拟模块 + override 注入端点。
 * 模板只从 virtual:sf-site / virtual:sf-catalog 取数据，不关心来自兜底还是 override。
 * GET /__site 返回兜底（只读）；POST /__site 接收 override（存内存，不写 fixtures）。
 */
function siteDataPlugin() {
  return {
    name: "sf-site-data",
    resolveId(id) {
      if (id === "virtual:sf-site") return SITE_VIRTUAL_ID;
      if (id === "virtual:sf-catalog") return CATALOG_VIRTUAL_ID;
    },
    async load(id) {
      if (id !== SITE_VIRTUAL_ID && id !== CATALOG_VIRTUAL_ID) return;
      const data = await readTemplateData();
      const key = id === SITE_VIRTUAL_ID ? "site" : "catalog";
      if (preview) {
        if (!globalThis.__SF_TEMPLATE_DATA) globalThis.__SF_TEMPLATE_DATA = data;
        return virtualModule(key);
      }
      return `export default ${JSON.stringify(data[key])};`;
    },
    configureServer(server) {
      // flat fixtures 中的静态资源按逻辑 URL 提供，dev 与发布同源
      server.middlewares.use((req, res, next) => {
        const url = (req.url || "").split("?")[0];
        const file = readFixtures(fixtureDir).assets[url];
        if (!file) return next();
        const ext = url.slice(url.lastIndexOf("."));
        res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
        res.end(readFileSync(file));
      });
      // 开发期仅注入宿主提供的预览桥接脚本；模板组件与发布构建零感知
      if (preview) {
        const host = process.env.SF_WORKSPACE_URL || "http://127.0.0.1:5184";
        server.middlewares.use((_req, res, next) => {
          const chunks = [];
          const origWrite = res.write.bind(res);
          const origEnd = res.end.bind(res);
          const isHtml = () => String(res.getHeader("Content-Type") || "").includes("text/html");
          res.write = (chunk, ...args) => {
            if (isHtml()) { chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk ?? "")); return true; }
            return origWrite(chunk, ...args);
          };
          res.end = (chunk, ...args) => {
            if (isHtml() || chunks.length) {
              if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
              let html = Buffer.concat(chunks).toString("utf8");
              if (html.includes("</body>")) {
                html = html.replace("</body>", `<script src="${host}/__preview-bridge.js"></script></body>`);
              }
              return origEnd(Buffer.from(html), ...args);
            }
            return origEnd(chunk, ...args);
          };
          next();
        });
      }
      server.watcher.add([fixtureDir]);
      server.watcher.on("change", (file) => {
        if (file.startsWith(fixtureDir)) {
          server.ws.send({ type: "full-reload" });
        }
      });

      server.middlewares.use("/__site", (req, res) => {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Headers", "content-type");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return; }
        if (req.method === "GET") {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(readSite()));
          return;
        }
        if (req.method === "POST") {
          let body = "";
          req.on("data", (c) => { body += c; });
          req.on("end", async () => {
            try {
              // 唯一载荷：{ site?, catalog? }（由 workspace preview-bridge 投影；site 为完整 SiteData）
              const raw = JSON.parse(body);
              currentSite = raw?.site !== undefined ? siteDataSchema.parse(raw.site) : null;
              if (raw?.catalog !== undefined) {
                currentCatalog = z.array(z.record(z.string(), z.unknown())).parse(raw.catalog);
              }
              // 原地更新 site 与 catalog：虚拟模块持有的引用即时可见，触发 HMR
              const fresh = await readTemplateData();
              if (globalThis.__SF_TEMPLATE_DATA) {
                Object.assign(globalThis.__SF_TEMPLATE_DATA.site, fresh.site);
                globalThis.__SF_TEMPLATE_DATA.catalog.length = 0;
                globalThis.__SF_TEMPLATE_DATA.catalog.push(...fresh.catalog);
              } else {
                globalThis.__SF_TEMPLATE_DATA = fresh;
              }
              server.ws.send({ type: "full-reload" });
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ ok: true }));
            } catch (e) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(e) }));
            }
          });
          return;
        }
        res.statusCode = 405;
        res.end();
      });
    },
  };
}

export default defineConfig({
  site: "https://balbinasafari.com",
  integrations: [tailwind({ config: { path: tailwindConfig } })],
  output: "static",
  build: { inlineStylesheets: "auto" },
  vite: {
    plugins: [siteDataPlugin()],
    define: {
      "import.meta.env.PREVIEW": JSON.stringify(preview ? "true" : "false"),
    },
  },
});
