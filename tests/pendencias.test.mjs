import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entregasAtrasadas, notasParadas } from '../site/js/pendencias.js';

test('entregasAtrasadas usa a previsão do item ou, sem ela, a da OV', () => {
  const linhas = [
    { id: 1, situacao: 'aguardando', previsao_entrega: '2026-11-30', ovs: { previsao_entrega: null } },
    { id: 2, situacao: 'parcial', previsao_entrega: null, ovs: { previsao_entrega: '2026-11-01' } },
    { id: 3, situacao: 'entregue', previsao_entrega: '2026-01-01', ovs: {} },
    { id: 4, situacao: 'aguardando', previsao_entrega: '2026-12-10', ovs: {} },
    { id: 5, situacao: 'cancelado', previsao_entrega: '2026-01-01', ovs: {} },
  ];
  assert.deepEqual(entregasAtrasadas(linhas, '2026-12-02').map((l) => [l.id, l.dias]), [[2, 31], [1, 2]]);
});

test('notasParadas: sem CP há mais de 10 dias da emissão', () => {
  const notas = [
    { id: 'a', emissao: '2026-11-01', cp_id: null },
    { id: 'b', emissao: '2026-11-28', cp_id: null },
    { id: 'c', emissao: '2026-10-01', cp_id: 'x' },
  ];
  assert.deepEqual(notasParadas(notas, '2026-12-02').map((n) => n.id), ['a']);
});
