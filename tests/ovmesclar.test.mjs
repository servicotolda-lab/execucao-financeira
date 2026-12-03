import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesclarItens } from '../site/js/ovmesclar.js';

const lido = (item_numero, quantidade, montante, extra = {}) => ({ item_numero, quantidade, unidade: 'PC', previsao: '2026-09-08', designacao: 'JUNTA',
  ref_encomendada: 'R18', ref_confirmada: 'R18', preco_unit: 10, total_sem_impostos: quantidade * 10, montante, ...extra });

test('cotação que vira OV: mesmo Item nº atualiza, item novo entra, item que sumiu fica avisado', () => {
  const existentes = [
    { ov_linha_id: 'a', item_numero: '10', quantidade: 3, total_moeda: 30, preco_unit_moeda: 10, previsao_entrega: '2026-09-02' },
    { ov_linha_id: 'b', item_numero: '20', quantidade: 1, total_moeda: 10, preco_unit_moeda: 10, previsao_entrega: null }];
  const r = mesclarItens(existentes, [lido('10', 6, 63.5), lido('30', 2, 21)]);
  assert.deepEqual(r.atualizar, [{ id: 'a', quantidade: 6, preco_unit_moeda: 10, total_moeda: 63.5, previsao_entrega: '2026-09-08', ref_confirmada: 'R18' }]);
  assert.equal(r.novos.length, 1);
  assert.equal(r.novos[0].item_numero, '30');
  assert.deepEqual(r.semCorrespondente, ['20']);
});

test('item lido igual ao que já existe não gera atualização', () => {
  const existentes = [{ ov_linha_id: 'a', item_numero: '10', quantidade: 6, total_moeda: 63.5, preco_unit_moeda: 10, previsao_entrega: '2026-09-08', ref_confirmada: 'R18' }];
  const r = mesclarItens(existentes, [lido('10', 6, 63.5)]);
  assert.equal(r.atualizar.length, 0);
  assert.equal(r.novos.length, 0);
});
