import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lerTextoOV } from '../site/js/lerov.js';

const ov = lerTextoOV(readFileSync(new URL('./fixtures/ov-ocr.txt', import.meta.url), 'utf8'));
const cot = lerTextoOV(readFileSync(new URL('./fixtures/cot-ocr.txt', import.meta.url), 'utf8'));

test('OV Helibras: cabeçalho', () => {
  assert.equal(ov.tipo, 'ov');
  assert.equal(ov.numero, '6800785');
  assert.equal(ov.data, '2026-05-19');
  assert.equal(ov.moeda, 'USD');
  assert.equal(ov.total_com_impostos, 2938.72);
});

test('OV Helibras: itens com Qtd., designação, refs, previsão e valores', () => {
  assert.equal(ov.itens.length, 4);
  assert.deepEqual(ov.itens[0], { item_numero: '10', quantidade: 6, unidade: 'PC', previsao: '2026-09-08', designacao: 'R18-20B9NJUNTA DE BORRACHA VUL',
    ref_encomendada: 'R18-20B9', ref_confirmada: 'R18-20B9', preco_unit: 66.7, total_sem_impostos: 400.2, montante: 420.77 });
  assert.deepEqual(ov.itens.map((i) => i.item_numero), ['10', '30', '40', '50']);
  assert.deepEqual(ov.itens.map((i) => i.montante), [420.77, 1619.04, 101.74, 797.17]);
  assert.equal(ov.itens[1].quantidade, 13);
  assert.equal(ov.itens[1].ref_encomendada, '22129BE140182L');
});

test('Cotação Helibras: número, validade e itens', () => {
  assert.equal(cot.tipo, 'cotacao');
  assert.equal(cot.numero, '21530321');
  assert.equal(cot.data, '2026-05-08');
  assert.equal(cot.validade, '2026-06-08');
  assert.equal(cot.itens.length, 5);
  assert.equal(cot.total_com_impostos, 1946.96);
  assert.equal(Math.round(cot.itens.reduce((s, i) => s + i.montante, 0) * 100) / 100, 1946.96);
});
