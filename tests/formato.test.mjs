import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerNumeroBR, formatarMoeda, formatarNumero, lerDataBR, formatarData } from '../site/js/formato.js';

test('lerNumeroBR entende o formato brasileiro', () => {
  assert.equal(lerNumeroBR('1.234,56'), 1234.56);
  assert.equal(lerNumeroBR('0,5'), 0.5);
  assert.equal(lerNumeroBR('1234'), 1234);
  assert.equal(lerNumeroBR(' R$ 2.000,10 '), 2000.1);
  assert.equal(lerNumeroBR('-200,00'), -200);
  assert.equal(lerNumeroBR('abc'), null);
  assert.equal(lerNumeroBR(''), null);
  assert.equal(lerNumeroBR(null), null);
});

test('formatarMoeda usa símbolo e vírgula', () => {
  assert.equal(formatarMoeda(1234.5), 'R$ 1.234,50');
  assert.equal(formatarMoeda(10, 'USD'), 'US$ 10,00');
  assert.equal(formatarMoeda(10, 'EUR'), '€ 10,00');
  assert.equal(formatarMoeda(-200), '-R$ 200,00');
  assert.equal(formatarMoeda(null), '');
});

test('formatarNumero respeita casas', () => {
  assert.equal(formatarNumero(5.15, 4), '5,1500');
  assert.equal(formatarNumero(1234567.891), '1.234.567,89');
});

test('datas no formato dd/mm/aaaa', () => {
  assert.equal(lerDataBR('31/12/2026'), '2026-12-31');
  assert.equal(lerDataBR('31/02/2026'), null);
  assert.equal(lerDataBR('2026-12-31'), null);
  assert.equal(formatarData('2026-12-31'), '31/12/2026');
  assert.equal(formatarData(null), '');
});
