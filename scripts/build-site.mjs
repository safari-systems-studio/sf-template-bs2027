import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTRACT_VERSION, readCollectionFixtures, readSiteFragments } from './fixtures.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fragmentDir = path.join(root, 'astro/src/data/site');
const fixtureDir = path.join(root, 'astro/src/data/fixtures/collections');

const site = readSiteFragments(fragmentDir);
const collections = readCollectionFixtures(fixtureDir);

console.log(JSON.stringify({
  ok: true,
  contractVersion: CONTRACT_VERSION,
  fragments: 4,
  collections: collections.length,
  ids: collections.map((c) => c.id),
}));
