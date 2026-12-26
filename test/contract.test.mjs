import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRenderData, projectRenderData } from '@safari-systems-studio/template-engine';
import { readFixtures } from '@safari-systems-studio/template-engine/fixtures';

const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(path.join(root, 'template.manifest.json'), 'utf8'));
const fixtures = readFixtures(path.join(root, 'fixtures'));
const { site, collections, assets } = fixtures;
const renderData = projectRenderData(createRenderData(site, collections).site, collections);

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(full) : /\.(astro|ts|mjs)$/.test(entry.name) ? [full] : [];
  });
}

function buildWithManifest(out, renderFile) {
  const [bin, ...args] = manifest.contract.commands.build.split(/\s+/);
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
    }
  });

  it('manifest declares versioned contract and standard Astro build command', () => {
    assert.equal(manifest.contract.contractVersion, '2.0');
    assert.equal(manifest.contract.protocolVersion, 'edit-bridge@1');
    assert.equal(manifest.contract.input, 'RenderData@2');
    assert.equal(manifest.contract.output.fieldAttribute, 'data-field');
    assert.equal(manifest.contract.commands.build, 'pnpm exec astro build');
  });

  it('consumes generic Collection shape only, no business field schemas (D12)', () => {
    const forbidden = /DestinationItem|PackageItem|BlogItem|DetailItem|destinationItemDataSchema|packageItemDataSchema|blogItemDataSchema|priceTierSchema|packageDaySchema/;
    const hits = sourceFiles(path.join(root, 'src'))
      .filter((file) => forbidden.test(readFileSync(file, 'utf8')));
    assert.deepEqual(hits, []);
  });

  it('standard Astro build renders projected RenderData and emits data-field for host to strip', () => {
    const input = structuredClone(renderData);
    input.site.globals.brandName = 'Contract Test Tours';
    const work = mkdtempSync(path.join(tmpdir(), 'sf-tpl-'));
    const out = path.join(work, 'dist');
    const renderFile = path.join(work, 'render-data.json');
    writeFileSync(renderFile, JSON.stringify(input));

    const result = buildWithManifest(out, renderFile);
    assert.equal(result.status, 0, result.stderr || result.stdout);

    const expected = [
      'index.html', 'about/index.html', 'contact/index.html',
      'destinations/index.html', 'packages/index.html',
      'destinations/serengeti/index.html', 'packages/classic-northern-circuit/index.html',
      '404.html',
    ];
    for (const route of expected) {
      const page = readFileSync(path.join(out, route), 'utf8');
      assert.match(page, /<!DOCTYPE html>/);
      assert.match(page, /data-field=/, `${route} must emit standard data-field for host post-processing`);
      assert.doesNotMatch(page, /__preview-bridge\.js/, `${route} leaks editor bridge`);
    }
    assert.ok(assets['/images/photos/hero.jpg'], 'hero image must be in flat fixtures');
    assert.ok(assets['/favicon.svg'], 'favicon must be in flat fixtures');
    assert.ok(assets['/robots.txt'], 'robots.txt must be in flat fixtures');
    assert.equal(readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.json')).length, 0, 'fixture JSON must never leak into dist');
    const home = readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(home, /Contract Test Tours/);
    assert.match(home, /<video[^>]*src="\/images\/photos\/hero\.mp4"/);
    const sections = site.pages.home.sections;
    assert.ok(home.includes(sections.find((s) => s.code === 'valueProps').cards[0].body), 'valueProps cards should render from SiteData');
    assert.ok(home.includes(sections.find((s) => s.code === 'testimonialStats').stats[0].value), 'stats should render from SiteData');
    assert.ok(home.includes('View All Destinations'), 'destinations section link should render');
    assert.ok(home.includes('View All Packages'), 'packages section link should render');
  });

  it('rejects wrong contractVersion before rendering', () => {
    const work = mkdtempSync(path.join(tmpdir(), 'sf-tpl-bad-'));
    const out = path.join(work, 'dist');
    const renderFile = path.join(work, 'render-data.json');
    writeFileSync(renderFile, JSON.stringify({ contractVersion: '1.5', site: {}, collections: [] }));
    const result = buildWithManifest(out, renderFile);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr || result.stdout, /RenderData@2/);
  });
});
