import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
let count = 0;
for (const directory of ['models', 'views', 'controllers']) {
  for (const file of await readdir(path.join(root, directory))) {
    if (!file.endsWith('.js')) continue;
    const absolute = path.join(root, directory, file), source = await readFile(absolute, 'utf8');
    execFileSync(process.execPath, ['--check', absolute], { stdio: 'pipe' }); count++;
    for (const [, reference] of source.matchAll(/(?:from\s*|import\s*(?:\(\s*)?)['"](\.[^'"]+)['"]/g)) assert.ok((await stat(path.resolve(path.dirname(absolute), reference))).isFile(), reference);
    if (directory === 'models') assert.doesNotMatch(source, /\.\.\/(?:controllers|views)\/|innerHTML|querySelector|createElement/);
    if (directory === 'controllers') assert.doesNotMatch(source, /<[a-z][\w-]*(?:\s|>)/i, 'El renderizado HTML pertenece a views: ' + file);
    if (directory === 'views') assert.doesNotMatch(source, /\bfetch\s*\(|\b(?:localStorage|sessionStorage)\s*\./);
    if (!(directory === 'models' && file === 'api.js')) assert.doesNotMatch(source, /\bfetch\s*\(/, 'El transporte pertenece a models/api.js');
    if (directory !== 'models') assert.doesNotMatch(source, /\b(?:localStorage|sessionStorage)\s*\./, 'El almacenamiento pertenece a models');
  }
}
for (const page of (await readdir(root)).filter(file => file.endsWith('.html'))) {
  const source = await readFile(path.join(root, page), 'utf8');
  for (const [, resource] of source.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:|#|\/\/)/i.test(resource)) continue;
    const clean = resource.split(/[?#]/)[0]; if (!clean) continue;
    assert.ok((await stat(path.resolve(root, clean))).isFile(), `${page}: ${resource}`);
  }
}
console.log(`MVC, sintaxis e imports: ${count} módulos; recursos HTML correctos.`);
