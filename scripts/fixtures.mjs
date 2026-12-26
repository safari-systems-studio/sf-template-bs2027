import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { collectionFromItems } from '@safari-systems-studio/template-engine';

/** 模板契约与兜底 fragments 的唯一读取实现（astro.config / scripts / test 共用） */
export const CONTRACT_VERSION = '2.0';
const FRAGMENTS = ['globals', 'layout', 'tokens', 'pages'];

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function readSiteFragments(fragmentDir) {
  return {
    contractVersion: CONTRACT_VERSION,
    ...Object.fromEntries(FRAGMENTS.map((name) => [name, readJson(path.join(fragmentDir, `${name}.json`))])),
  };
}

/** 文件名即 collection id；文件内容只放 items 数组，元数据由文件名派生。 */
export function readCollectionFixtures(dir) {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const id = path.basename(file, '.json');
      const items = readJson(path.join(dir, file));
      if (!Array.isArray(items)) throw new Error(`${file} must contain an array of collection items`);
      return collectionFromItems(id, items);
    });
}
