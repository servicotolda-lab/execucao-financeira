import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipoDaNatureza, totaisPorTipo, totaisPorEmpresa, notasPorMes } from '../site/js/painel-dados.js';

const emp = (numero, natureza, fornecedor_id, valor_atual, pago, reservado) => ({ numero, natureza, fornecedor_id, valor_atual, pago, reservado,
  saldo_real: valor_atual - pago, saldo_futuro: valor_atual - pago - reservado });
const empenhos = [emp('2026NE1', '339030', 'H', 1000, 400, 100), emp('2026NE2', '339039', 'H', 500, 500, 0), emp('2025NE3', '339030', 'S', 300, 0, 50), emp('2026NE4', '449052', 'S', 200, 0, 0)];

test('tipo pela natureza: 30 material, 39 serviço, 52 permanente', () => {
  assert.equal(tipoDaNatureza('339030'), 'material');
  assert.equal(tipoDaNatureza('339039'), 'servico');
  assert.equal(tipoDaNatureza('449052'), 'permanente');
  assert.equal(tipoDaNatureza('339014'), 'outros');
});

test('totais separados por tipo', () => {
  const t = totaisPorTipo(empenhos);
  assert.deepEqual(t.material, { empenhado: 1300, pago: 400, reservado: 150, saldo_real: 900, saldo_futuro: 750, qtd: 2 });
  assert.equal(t.servico.pago, 500);
  assert.equal(t.permanente.empenhado, 200);
});

test('totais por empresa, cada tipo separado', () => {
  const linhas = totaisPorEmpresa(empenhos, [{ id: 'H', nome_curto: 'Helibras' }, { id: 'S', nome_curto: 'Safran' }]);
  assert.equal(linhas[0].empresa, 'Helibras');
  assert.equal(linhas[0].material.empenhado, 1000);
  assert.equal(linhas[0].servico.empenhado, 500);
  assert.equal(linhas[0].total.empenhado, 1500);
  assert.equal(linhas[1].empresa, 'Safran');
  assert.equal(linhas[1].permanente.empenhado, 200);
});

test('notas por mês do ano, material e serviço separados', () => {
  const r = notasPorMes([{ emissao: '2026-01-10', valor: 100, tipo: 'material' }, { emissao: '2026-01-20', valor: 50, tipo: 'servico' },
    { emissao: '2026-03-02', valor: 10, tipo: 'material' }, { emissao: '2025-03-02', valor: 999, tipo: 'material' }, { emissao: null, valor: 5, tipo: 'material' }], 2026);
  assert.equal(r.material.length, 12);
  assert.equal(r.material[0], 100);
  assert.equal(r.servico[0], 50);
  assert.equal(r.material[2], 10);
  assert.equal(r.material[1], 0);
});
