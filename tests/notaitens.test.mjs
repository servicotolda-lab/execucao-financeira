import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarItemNota } from '../site/js/notaitens.js';

const itens = [{ id: 'i1', pn: '350A27118620', nomenclatura: 'ESPAÇADOR' }];

test('item vindo de OV: valor = qtd × unitário quando o total não é informado', () => {
  assert.deepEqual(montarItemNota({ ovLinhaId: 'L1', quantidade: 2, valorUnitario: 100.5 }, itens),
    { registro: { ov_linha_id: 'L1', item_id: null, descricao: null, quantidade: 2, valor_unitario: 100.5, valor: 201 } });
});

test('item livre com PN já cadastrado usa o item', () => {
  const r = montarItemNota({ pn: '350a27118620', quantidade: 1, valorTotal: 50 }, itens);
  assert.equal(r.registro.item_id, 'i1');
  assert.equal(r.registro.valor, 50);
  assert.equal(r.novoItem, undefined);
});

test('item livre com PN novo pede cadastro do item', () => {
  const r = montarItemNota({ pn: 'PN-NOVO', descricao: 'PORCA', quantidade: 3, valorUnitario: 10 }, itens);
  assert.deepEqual(r.novoItem, { pn: 'PN-NOVO', nomenclatura: 'PORCA' });
  assert.equal(r.registro.valor, 30);
});

test('erros claros', () => {
  assert.match(montarItemNota({ quantidade: 1, valorTotal: 5 }, itens).erro, /OV|PN|descrição/);
  assert.match(montarItemNota({ ovLinhaId: 'L1', quantidade: 0, valorTotal: 5 }, itens).erro, /quantidade/i);
  assert.match(montarItemNota({ pn: 'PN-NOVO', quantidade: 1, valorTotal: 5 }, itens).erro, /nomenclatura/i);
  assert.match(montarItemNota({ ovLinhaId: 'L1', quantidade: 1 }, itens).erro, /valor/i);
});
