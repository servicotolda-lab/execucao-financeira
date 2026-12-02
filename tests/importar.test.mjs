import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerPlanilha, lerNE, lerCP } from '../site/js/importar.js';

const CAB = ['Nomenclatura', 'PN\n(Part Number)', 'QT\nSolic.', 'Cot.\nUnit U$', 'Total\nU$', 'Cot.\nUnit R$', 'Total R$', 'CT / OV', 'Data /\nDólar', 'Empresa',
  'Previsão\nEntrega', 'NF', 'QTD\nEntregue', 'Valor\nNota R$', 'Data\nNota', 'Valor restante', 'NE\nPrevista', 'NE\nUtilizada', 'CP', 'Atraso', 'Obs. /\nCobrança', 'Status', 'Ciclo'];
const d = (s) => { const [a, m, dd] = s.split('-').map(Number); return new Date(Date.UTC(a, m - 1, dd)); };

const ABA_2026 = [
  ['r0'], ['SOLICITAÇÃO / OV'], CAB,
  ['ESPAÇADOR', '350A27118620', 2, 821.69, 1711.84, 4272.79, 8901.57, '21512563 - 6704514', 5.2, 'HELIBRAS', d('2026-06-15'), 116834, 2, 8958.7, d('2026-05-29'), 0, '2024NE002013', '2024NE002013', '', '', '', 'Entregue', 'Encerrado'],
  ['BUCHA', '350A27106027', 4, 49.16, 204.84, 255.63, 1065.17, '', '', 'HELIBRAS', d('2026-06-15'), '', '', '', '', 1065.17, '2025NE002943', '', '', '⚠️ ATRASADO', 'Solicitado o cancelamento', 'Aguardando'],
  ['ESPAÇADOR', '350A27118620', 2, 821.69, 1711.84, 4272.79, '', '', '', 'HELIBRAS', '', '', '', '', '', 0, '2025NE002943', '', '', '', '', 'CANCELADO'],
  [],
  CAB,
  ['FITA AZUL', '471L19BLEU', 66, 60.59, 126.23, 313.86, 653.87, '6702297', 5.18, 'HELIBRAS', d('2026-06-15'), '67109 - 73353', 66, 657.36, '24/02/26 - 25/05/26', 0, '2024NE002013', '', '', '', '', 'Entregue'],
  [],
  ['Material Revisão geral MOD#01', '', 1, '-', '-', 422498.22, 422498.22, '297713', '-', 'SAFRAN', d('2026-12-01'), '', '', '', '', 422498.22, '2026NE000985', '', '', '', '', 'Aguardando'],
  ['Serviço Revisão geral MOD#01', '', 1, '-', '-', 100334.65, 100334.65, '', '', 'SAFRAN', d('2026-12-01'), '', '', '', '', 100334.65, '2024NE004638', '', '', '', '', 'Aguardando'],
  ['FUSÍVEL', 'HA23-16U', 'inte', 7.01, 146.02, 36.17, 753.46, '21513302 - 6726199', 5.16, 'HELIBRAS', d('2026-10-20'), 69526, 13, 490, d('2026-03-30'), 263.46, '2024NE000408', '', '', '', '', 'Parcial'],
];
const ABA_CP = [
  ['CP', 'Nota', 'Valor', 'Empenho', 'Data', 'Observação'],
  ['63469.000409/2026-08 52/2026', 116834, 8958.70, '2024NE002013', d('2026-06-16')],
  ['', 73353, 330.21, '2024NE002013'],
  [],
  ['', 20505, 1341748.74, '24NE4728 / 25NE3390'],
  [],
  ['63469.000592/2026-20 80/2026', 79170, 8340, '2024NE001975', d('2026-10-15'), '/ 2025NE002943'],
];
const empenhos = { '2024NE002013': { fornecedor: 'Helibras', natureza: '339030' }, '2024NE001975': { fornecedor: 'Helibras', natureza: '339030' },
  '2025NE003390': { fornecedor: 'Safran', natureza: '339039' } };

test('lerNE normaliza números de empenho', () => {
  assert.equal(lerNE('2024NE002013'), '2024NE002013');
  assert.equal(lerNE('24ne4728'), '2024NE004728');
  assert.equal(lerNE('XXXX'), null);
});

test('lerCP separa número e NUP, mesmo grudados', () => {
  assert.deepEqual(lerCP('63469.000409/2026-08 52/2026'), { numero: '52/2026', nup: '63469.000409/2026-08' });
  assert.deepEqual(lerCP('63469.000465/2026-2161/2026'), { numero: '61/2026', nup: '63469.000465/2026-21' });
  assert.deepEqual(lerCP('2/26'), { numero: '2/2026', nup: null });
  assert.deepEqual(lerCP('17/26 – 6349.000139/26'), { numero: '17/2026', nup: '6349.000139/26' });
});

test('OVs: agrupa por CT/OV, PTAX da OV, moeda e cancelados', () => {
  const r = lerPlanilha({ '2026': ABA_2026, 'Controle de CP': ABA_CP }, { empenhos });
  const nums = r.ovs.map((o) => o.numero);
  assert.deepEqual(nums, ['21512563 - 6704514', '6702297', '297713', '21513302 - 6726199']);
  const ov1 = r.ovs[0];
  assert.equal(ov1.moeda, 'USD'); assert.equal(ov1.ptax, 5.2); assert.equal(ov1.fornecedor, 'Helibras');
  assert.equal(ov1.linhas.length, 3);
  const [l1, l2, l3] = ov1.linhas;
  assert.equal(l1.preco_unit_moeda, 821.69); assert.equal(l1.total_moeda, 1711.84); assert.equal(l1.quantidade, 2);
  assert.equal(l1.empenho, '2024NE002013'); assert.equal(l1.situacao, 'entregue');
  assert.equal(l2.situacao, 'aguardando'); assert.equal(l2.empenho, '2025NE002943');
  assert.equal(l3.situacao, 'cancelado');
  const mod = r.ovs[2];
  assert.equal(mod.moeda, 'BRL'); assert.equal(mod.fornecedor, 'Safran'); assert.equal(mod.linhas.length, 2);
  assert.equal(mod.linhas[1].empenho, '2024NE004638');
  assert.equal(mod.linhas[0].preco_unit_moeda, 422498.22); assert.equal(mod.linhas[0].total_moeda, 422498.22);
  assert.equal(ov1.linhas[2].total_moeda, 1711.84);
});

test('quantidade ilegível vira 1 e entra nas pendências', () => {
  const r = lerPlanilha({ '2026': ABA_2026 }, { empenhos });
  const fus = r.ovs[3].linhas[0];
  assert.equal(fus.quantidade, 1);
  assert.ok(r.problemas.some((p) => /FUSÍVEL/.test(p) && /quantidade/i.test(p)));
});

test('notas: valor da CP manda, itens vêm das abas, rateio só quando o empenho é único', () => {
  const r = lerPlanilha({ '2026': ABA_2026, 'Controle de CP': ABA_CP }, { empenhos });
  const n = (num) => r.notas.find((x) => x.numero === String(num));
  const a = n(116834);
  assert.equal(a.valor, 8958.7); assert.equal(a.fornecedor, 'Helibras'); assert.equal(a.cp, '52/2026');
  assert.equal(a.emissao, '2026-05-29');
  assert.deepEqual(a.rateios, [{ empenho: '2024NE002013', valor: 8958.7 }]);
  assert.equal(a.itens.length, 1); assert.equal(a.itens[0].quantidade, 2);
  assert.equal(n(73353).cp, '52/2026');
  assert.deepEqual(n(79170).rateios, []);
  assert.ok(r.problemas.some((p) => /79170/.test(p)));
  assert.equal(n(20505).fornecedor, 'Safran'); assert.deepEqual(n(20505).rateios, []); assert.equal(n(20505).cp, null);
  assert.ok(r.problemas.some((p) => /20505/.test(p)));
  assert.ok(r.problemas.some((p) => /67109 - 73353/.test(p)));
  assert.deepEqual(r.cps.map((c) => c.numero), ['52/2026', '80/2026']);
  assert.equal(r.cps[0].nup, '63469.000409/2026-08'); assert.equal(r.cps[0].data, '2026-06-16');
});

test('resumo por aba bate com o Total R$ da planilha', () => {
  const r = lerPlanilha({ '2026': ABA_2026 }, { empenhos });
  assert.equal(r.resumo['2026'].linhas, 7);
  assert.equal(r.resumo['2026'].totalPlanilha, Math.round((8901.57 + 1065.17 + 653.87 + 422498.22 + 100334.65 + 753.46) * 100) / 100);
});

test('num lê valores como aparecem na planilha (R$, $ e negativos)', async () => {
  const { num } = await import('../site/js/importar.js');
  assert.equal(num('R$ 1.065,17'), 1065.17);
  assert.equal(num('$1.711,84'), 1711.84);
  assert.equal(num('-R$ 293,37'), -293.37);
  assert.equal(num('R$ 5,18'), 5.18);
  assert.equal(num('xxxx'), null);
});
