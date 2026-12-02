import { test } from 'node:test';
import assert from 'node:assert/strict';
import { totalLinhaOV, somaRateio, situacaoRateio } from '../site/js/calculos.js';

test('totalLinhaOV converte pelo PTAX da OV', () => {
  assert.equal(totalLinhaOV({ quantidade: 2, preco_unit_moeda: 100, impostos_moeda: 10, ptax: 5.15, moeda: 'USD' }), 1081.5);
  assert.equal(totalLinhaOV({ quantidade: 3, preco_unit_moeda: 10, impostos_moeda: 0, ptax: null, moeda: 'BRL' }), 30);
  assert.equal(totalLinhaOV({ quantidade: 1, preco_unit_moeda: 10, ptax: null, moeda: 'USD' }), null);
});

test('somaRateio e situacaoRateio', () => {
  assert.equal(somaRateio([{ valor: 700 }, { valor: 500 }]), 1200);
  assert.equal(situacaoRateio(1200, [{ valor: 700 }, { valor: 400 }]), 'incompleto');
  assert.equal(situacaoRateio(1200, [{ valor: 700 }, { valor: 500 }]), 'completo');
  assert.equal(situacaoRateio(1200, [{ valor: 1300 }]), 'excedido');
  assert.equal(situacaoRateio(0.3, [{ valor: 0.1 }, { valor: 0.2 }]), 'completo');
});

test('totalLinhaOV usa o Total na moeda quando informado (como na planilha)', () => {
  assert.equal(totalLinhaOV({ quantidade: 66, preco_unit_moeda: 50.97, total_moeda: 106.18, ptax: 5.18, moeda: 'USD' }), 550.01);
  assert.equal(totalLinhaOV({ quantidade: 2, preco_unit_moeda: 10, total_moeda: null, ptax: 5, moeda: 'USD' }), 100);
});
