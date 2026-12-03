import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pendentesDoPN } from '../site/js/receber.js';

const l = (id, pn, ref, previsao, falta) => ({ ov_linha_id: id, pn, ref_confirmada: ref, previsao_entrega: previsao, qtd_falta: falta, ov_numero: `OV-${id}` });
const linhas = [l('a', 'R18-20B9', 'R18-20B9', '2026-09-08', 6), l('b', '22129BE140182L', '22129BE140182L', '2026-06-08', 13),
  l('c', 'R18-20B9', 'R18-20B9', '2026-03-01', 2), l('d', 'R18-20B9', null, '2026-01-01', 0), l('e', 'X1', 'r18 20b9', null, 1)];

test('acha pelo PN (encomendado ou confirmado), ignora maiúscula, espaço e traço, só o que falta, mais antigo primeiro', () => {
  assert.deepEqual(pendentesDoPN(linhas, 'r1820b9').map((x) => x.ov_linha_id), ['c', 'a', 'e']);
  assert.deepEqual(pendentesDoPN(linhas, '22129BE').map((x) => x.ov_linha_id), ['b']);
  assert.deepEqual(pendentesDoPN(linhas, '  '), []);
});
