import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSOS, passosDoProcesso, progresso } from '../site/js/passos.js';

test('cada processo tem passos com título e explicação', () => {
  for (const p of ['solemp', 'nota', 'cp']) {
    assert.ok(PASSOS[p].length >= 5, p);
    for (const s of PASSOS[p]) { assert.ok(s.id && s.titulo && s.como, `${p}:${s.id}`); }
  }
});

test('passos condicionais: Taquari só com empenho da Taquari; certificado conforme material ou serviço', () => {
  const ids = (ctx) => passosDoProcesso('nota', ctx).map((s) => s.id);
  assert.ok(!ids({ tipo: 'material', taquari: false }).includes('taquari'));
  assert.ok(ids({ tipo: 'material', taquari: true }).includes('taquari'));
  assert.ok(ids({ tipo: 'material' }).includes('cert_bens'));
  assert.ok(!ids({ tipo: 'material' }).includes('cert_servico'));
  assert.ok(ids({ tipo: 'servico' }).includes('cert_servico'));
});

test('progresso: quantos feitos e qual o próximo', () => {
  const lista = passosDoProcesso('cp', {});
  const feitos = { [lista[0].id]: { feito: true }, [lista[2].id]: { feito: true } };
  const p = progresso(lista, feitos);
  assert.equal(p.feitos, 2);
  assert.equal(p.total, lista.length);
  assert.equal(p.proximo.id, lista[1].id);
  assert.equal(progresso(lista, Object.fromEntries(lista.map((s) => [s.id, { feito: true }]))).proximo, null);
});
