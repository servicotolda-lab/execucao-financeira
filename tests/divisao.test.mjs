import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reservaDoItemNaNE, sugerirDivisao } from '../site/js/divisao.js';

const item = { total_brl: 1000, quantidade: 10, qtd_entregue: 0, situacao: 'aguardando', empenho_reservado_id: 'A', empenho_complemento_id: null, valor_no_principal: null };

test('reserva do item numa NE: inteira na principal; dividida quando há 2ª NE; nada se entregue/cancelado', () => {
  assert.equal(reservaDoItemNaNE(item, 'A'), 1000);
  assert.equal(reservaDoItemNaNE(item, 'B'), 0);
  const dividido = { ...item, empenho_complemento_id: 'B', valor_no_principal: 600, qtd_entregue: 5, situacao: 'parcial' };
  assert.equal(reservaDoItemNaNE(dividido, 'A'), 300);
  assert.equal(reservaDoItemNaNE(dividido, 'B'), 200);
  assert.equal(reservaDoItemNaNE({ ...item, situacao: 'cancelado' }, 'A'), 0);
});

test('sugere quanto cabe na NE e o resto na 2ª NE, contando a reserva que o próprio item já tem nela', () => {
  // saldo futuro de A já desconta a reserva deste item (1000); disponível real = -400 + 1000 = 600
  assert.deepEqual(sugerirDivisao(item, 'A', -400), { cabe: 600, resto: 400, precisaDividir: true });
  assert.deepEqual(sugerirDivisao(item, 'A', 50), { cabe: 1000, resto: 0, precisaDividir: false });
  // NE nova (item não reservado nela) sem saldo nenhum
  assert.deepEqual(sugerirDivisao(item, 'C', -10), { cabe: 0, resto: 1000, precisaDividir: true });
  // item sem valor em R$: não dá para sugerir
  assert.equal(sugerirDivisao({ ...item, total_brl: null }, 'A', 0), null);
});
