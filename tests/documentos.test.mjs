import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentosExigidos } from '../site/js/documentos.js';

const chaves = (l) => l.map((d) => d.chave);

test('material sem Taquari segue o checklist do manual', () => {
  assert.deepEqual(chaves(documentosExigidos({ tipo: 'material', taquari: false })),
    ['nota_fiscal', 'certificado_bens', 'terd', 'nota_empenho', 'autorizacao_uso', 'simples', 'justificativa']);
});

test('serviço não tem TERD e usa certificado de prestação de serviço', () => {
  const l = documentosExigidos({ tipo: 'servico', taquari: false });
  assert.deepEqual(chaves(l), ['nota_fiscal', 'certificado_servico', 'nota_empenho', 'autorizacao_uso', 'simples', 'justificativa']);
  assert.match(l[1].nome, /Imediato/);
});

test('Taquari acrescenta os dois documentos extras', () => {
  const l = chaves(documentosExigidos({ tipo: 'material', taquari: true }));
  assert.ok(l.includes('termo_justificativa_taquari'));
  assert.ok(l.includes('justificativa_administrativa_taquari'));
  assert.equal(l.length, 9);
});
