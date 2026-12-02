import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explicarSaldo } from '../site/js/saldo.js';

test('explicarSaldo reproduz as contas do banco, linha a linha', () => {
  const r = explicarSaldo({
    valor_inicial: 1000,
    lancamentos: [{ tipo: 'reforco', valor: 200, motivo: 'r' }, { tipo: 'anulacao', valor: 100, motivo: 'a' }],
    rateios: [{ valor: 700, nota: '999001' }],
    reservas: [{ reservado: 1081.5, descricao: 'OV-T1 PN-T1' }],
  });
  assert.equal(r.valor_atual, 1100);
  assert.equal(r.pago, 700);
  assert.equal(r.reservado, 1081.5);
  assert.equal(r.saldo_real, 400);
  assert.equal(r.saldo_futuro, -681.5);
  assert.deepEqual(r.linhas.map((l) => l.valor), [1000, 200, -100, -700, -1081.5]);
});

test('explicarSaldo sem movimentos', () => {
  const r = explicarSaldo({ valor_inicial: 50, lancamentos: [], rateios: [], reservas: [] });
  assert.equal(r.saldo_futuro, 50);
  assert.equal(r.linhas.length, 1);
});
