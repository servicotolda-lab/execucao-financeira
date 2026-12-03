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

import { rotuloTipo, saldosPorEmpresaTipo, chegouEPagoPorMes } from '../site/js/painel-dados.js';

test('rótulo do tipo: 30 sobressalentes, 39 serviço, 52 permanente, outros pelo código', () => {
  assert.equal(rotuloTipo('339030'), 'Sobressalentes (30)');
  assert.equal(rotuloTipo('339039'), 'Serviço (39)');
  assert.equal(rotuloTipo('449052'), 'Permanente (52)');
  assert.equal(rotuloTipo('339014'), 'Natureza 339014');
});

test('saldo por empresa e tipo, cada um separado; permanente só aparece se tiver saldo', () => {
  const lista = saldosPorEmpresaTipo([...empenhos, emp('2026NE5', '449052', 'H', 100, 100, 0)], [{ id: 'H', nome_curto: 'Helibras' }, { id: 'S', nome_curto: 'Safran' }]);
  assert.deepEqual(lista.map((x) => `${x.empresa} ${x.rotulo}`), ['Helibras Sobressalentes (30)', 'Helibras Serviço (39)', 'Safran Sobressalentes (30)', 'Safran Permanente (52)']);
  assert.equal(lista[0].saldo_real, 600);
  assert.equal(lista[3].saldo_real, 200);
});

test('por mês: o que chegou (emissão da nota) e o que foi pago (data da CP enviada ou paga)', () => {
  const cps = [{ id: 'c1', data: '2026-02-05', situacao: 'enviada' }, { id: 'c2', data: '2026-03-01', situacao: 'montando' }];
  const r = chegouEPagoPorMes([{ emissao: '2026-01-10', valor: 100, cp_id: 'c1' }, { emissao: '2026-02-01', valor: 40, cp_id: 'c2' }, { emissao: '2025-12-01', valor: 7, cp_id: 'c1' }], cps, 2026);
  assert.equal(r.chegou[0], 100);
  assert.equal(r.chegou[1], 40);
  assert.equal(r.pago[1], 107);
  assert.equal(r.pago[2], 0);
});

import { agruparEmpenhos } from '../site/js/painel-dados.js';
test('empenhos agrupados por empresa, depois por ano (mais novo primeiro) e tipo', () => {
  const g = agruparEmpenhos(empenhos, { H: 'Helibras', S: 'Safran' });
  assert.deepEqual(g.map((x) => x.empresa), ['Helibras', 'Safran']);
  assert.deepEqual(g[0].grupos.map((x) => `${x.ano} ${x.rotulo}`), ['2026 Sobressalentes (30)', '2026 Serviço (39)']);
  assert.deepEqual(g[1].grupos.map((x) => `${x.ano} ${x.rotulo}`), ['2026 Permanente (52)', '2025 Sobressalentes (30)']);
  assert.equal(g[0].grupos[0].soma.saldo_real, 600);
  assert.equal(g[0].soma.empenhado, 1500);
});
