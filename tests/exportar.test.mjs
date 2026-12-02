import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraCSV } from '../site/js/csv.js';

test('paraCSV usa ponto e vírgula, vírgula decimal e aspas quando preciso', () => {
  const csv = paraCSV([{ numero: '2024NE002013', valor: 1234.5, obs: 'a;b "x"', vazio: null }]);
  assert.equal(csv, '﻿numero;valor;obs;vazio\r\n2024NE002013;1234,5;"a;b ""x""";\r\n');
});

test('paraCSV de lista vazia devolve só a marca de acentuação', () => {
  assert.equal(paraCSV([]), '﻿');
});

test('paraCSV escreve objetos como JSON', () => {
  assert.equal(paraCSV([{ d: { a: 1 } }]), '﻿d\r\n"{""a"":1}"\r\n');
});
