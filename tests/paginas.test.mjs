import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const pasta = new URL('../site/', import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), 'paginas-'));

for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.html'))) {
  test(`script da página ${arquivo} não tem erro de sintaxe`, () => {
    const html = readFileSync(join(pasta, arquivo), 'utf8');
    const scripts = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    assert.ok(scripts.length > 0, 'página sem script');
    scripts.forEach((s, i) => {
      const f = join(tmp, `${arquivo}-${i}.mjs`);
      writeFileSync(f, s);
      const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
    });
  });

  test(`página ${arquivo} só importa módulos que existem`, () => {
    const html = readFileSync(join(pasta, arquivo), 'utf8');
    for (const [, caminho] of html.matchAll(/from '\.\/(js\/[^']+)'/g))
      assert.doesNotThrow(() => readFileSync(join(pasta, caminho)), `falta ${caminho}`);
  });
}
