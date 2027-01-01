import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { siteDataSchema, projectForTemplate, i18nStringOf, CONTRACT_VERSION, PROTOCOL_VERSION, INPUT_FORMAT } from '@safari-systems-studio/sf-template-engine';
import { readFixtures } from '@safari-systems-studio/sf-template-engine/fixtures';

const root = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const fixtures = readFixtures(path.join(root, 'fixtures'), [
  { kind: 'destination', prefix: 'item' },
  { kind: 'package', prefix: 'package' },
  { kind: 'blog', prefix: 'blog' },
]);
const { site, catalog, assets } = fixtures;
const projected = projectForTemplate(siteDataSchema.parse(site), catalog);

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(full) : /\.(astro|ts|mjs)$/.test(entry.name) ? [full] : [];
  });
}

function buildDist(out, renderFile) {
  const [bin, ...args] = 'pnpm exec astro build'.split(/\s+/);
  return spawnSync(bin, [...args, '--outDir', out], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PREVIEW: 'false', SF_RENDER_DATA_FILE: renderFile },
  });
}

describe('template contract (Astro)', () => {
  it('模板源码零编辑桥接、零环境判断、零下标路径节点', () => {
    const files = sourceFiles(path.join(root, 'src'));
    const forbidden = /\b(isPreview|PREVIEW|editable|getFieldAttrs|sectionFieldAttrs|EditorBridge|bridge\.ts)\b/;
    const indexField = /data-field=\{?[^\n]*\$\{(?:i|j)\}/;
    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      assert.doesNotMatch(src, forbidden, `${file} leaks editor/preview concern`);
      assert.doesNotMatch(src, indexField, `${file} uses numeric index in data-field`);
      assert.doesNotMatch(src, /data-field="(title|body|eyebrow|stars)"/, `${file} uses relative data-field instead of FieldDef.id`);
    }
  });

  it('identifies itself via package.json and targets the engine contract constants', () => {
    assert.equal(pkg.name, '@safari-systems-studio/sf-template-bs2027');
    assert.ok(pkg.version);
    assert.equal(CONTRACT_VERSION, '3.0');
    assert.equal(PROTOCOL_VERSION, 'edit-bridge@1');
    assert.equal(INPUT_FORMAT, 'Site@3');
  });

  it('consumes generic Collection shape only, no business field schemas (D12)', () => {
    const forbidden = /DestinationItem|PackageItem|BlogItem|DetailItem|destinationItemDataSchema|packageItemDataSchema|blogItemDataSchema|priceTierSchema|packageDaySchema/;
    const hits = sourceFiles(path.join(root, 'src'))
      .filter((file) => forbidden.test(readFileSync(file, 'utf8')));
    assert.deepEqual(hits, []);
  });

  it('standard Astro build renders projected Site and catalog rows and emits data-field for host to strip', () => {
    const input = structuredClone(projected);
    input.site.globals.brandName = 'Contract Test Tours';
    const work = mkdtempSync(path.join(tmpdir(), 'sf-tpl-'));
    const out = path.join(work, 'dist');
    const renderFile = path.join(work, 'render-data.json');
    writeFileSync(renderFile, JSON.stringify(input));

    const result = buildDist(out, renderFile);
    assert.equal(result.status, 0, result.stderr || result.stdout);

    const expected = [
      'en/index.html', 'en/about/index.html', 'en/contact/index.html',
      'en/destinations/index.html', 'en/packages/index.html',
      'en/destinations/serengeti/index.html', 'en/packages/classic-northern-circuit/index.html',
      'zh/index.html', 'zh/about/index.html', 'zh/destinations/serengeti/index.html',
      'sw/index.html',
      '404.html',
    ];
    for (const route of expected) {
      const page = readFileSync(path.join(out, route), 'utf8');
      assert.match(page, /<!DOCTYPE html>/);
      assert.match(page, /data-field=/, `${route} must emit standard data-field for host post-processing`);
      assert.doesNotMatch(page, /__preview-bridge\.js/, `${route} leaks editor bridge`);
    }
    const rootRedirect = readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(rootRedirect, /http-equiv="refresh"[^>]*\/en\//, 'root redirects to default locale');
    assert.ok(assets['/images/photos/hero.jpg'], 'hero image must be in flat fixtures');
    assert.ok(assets['/favicon.svg'], 'favicon must be in flat fixtures');
    assert.ok(assets['/robots.txt'], 'robots.txt must be in flat fixtures');
    assert.equal(readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.json')).length, 0, 'fixture JSON must never leak into dist');
    const home = readFileSync(path.join(out, 'en/index.html'), 'utf8');
    assert.match(home, /Contract Test Tours/);
    assert.match(home, /<video[^>]*src="\/images\/photos\/hero\.mp4"/);
    assert.match(home, /<body data-page="\/"/, 'body anchors page via data-page');
    assert.match(home, /<section data-section="[^"]+"/, 'section anchors its stable id');
    assert.match(home, /data-field="\/\.[^"]+\.[^"]+\.title"/, 'leaf data-field equals FieldDef.id');
    const sections = site.pages.find((p) => p.id === '/').sections;
    assert.ok(home.includes(i18nStringOf(sections.find((s) => s.code === 'valueProps').blocks[1].body, 'en')), 'valueProps child blocks should render from SiteData');
    assert.ok(home.includes(i18nStringOf(sections.find((s) => s.code === 'testimonialStats').blocks[0].stats[0].value, 'en')), 'stats should render from SiteData');
    assert.ok(home.includes('View All Destinations'), 'destinations section link should render');
    assert.ok(home.includes('View All Packages'), 'packages section link should render');
    assert.match(home, /<html lang="en">/);
    assert.match(home, /href="\/en\/about"/, 'internal links are language-prefixed');
    const zhHome = readFileSync(path.join(out, 'zh/index.html'), 'utf8');
    assert.match(zhHome, /<html lang="zh">/);
    assert.match(zhHome, /关于我们/, 'locale-specific fields render in the prefixed language');
    assert.match(zhHome, /href="\/zh\/about"/, 'internal links follow current locale');
    const detail = readFileSync(path.join(out, 'en/destinations/serengeti/index.html'), 'utf8');
    assert.match(detail, /data-field="item\.destinations\.name"[^>]*>Serengeti National Park</,
      'detail page renders the catalog data row (Section.detail)');
    const other = readFileSync(path.join(out, 'en/destinations/ngorongoro/index.html'), 'utf8');
    assert.equal(detail.match(/<title>[^<]*<\/title>/)[0], other.match(/<title>[^<]*<\/title>/)[0],
      'head SEO is site-wide, no per-page override');
    assert.notEqual(detail.match(/<link rel="canonical" href="[^"]*"/)[0],
      other.match(/<link rel="canonical" href="[^"]*"/)[0], 'canonical follows current URL');
  });
});
