import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const expectedBase = process.env.VITE_BASE || '/store-learning-hub/';

test('dist/index.html exists and references subpath assets without root /assets/ 404s', () => {
  const htmlPath = path.join(distDir, 'index.html');
  assert.ok(fs.existsSync(htmlPath), 'dist/index.html must exist after build');

  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /<title>[^<]+<\/title>/i, 'dist/index.html must have a non-empty <title>');
  assert.ok(html.includes(expectedBase), `dist/index.html must reference base path ${expectedBase}`);
  assert.doesNotMatch(html, /(?:src|href)="\/assets\//, 'dist/index.html must not hardcode root /assets/ paths');
});

test('PWA manifest and service worker are generated with matching subpath scope', () => {
  const manifestPath = path.join(distDir, 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), 'dist/manifest.webmanifest must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.start_url, expectedBase);
  assert.equal(manifest.scope, expectedBase);

  const swPath = path.join(distDir, 'sw.js');
  assert.ok(fs.existsSync(swPath) && fs.statSync(swPath).size > 0, 'dist/sw.js must be generated and non-empty');
});
