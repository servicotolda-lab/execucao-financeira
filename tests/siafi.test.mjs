import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerLinhaContaCorrente } from '../site/js/siafi.js';

test('lê a linha da consulta CONRAZAO do SIAFI', () => {
  assert.deepEqual(lerLinhaContaCorrente('N 1 236885 3050000144 339030   785900 P3MACI001L0      600.000,00 C'), {
    esfera: 1, ptres: '236885', fonte: '3050000144', natureza: '339030', ugr: '785900', pi: 'P3MACI001L0', valor: 600000,
  });
  assert.deepEqual(lerLinhaContaCorrente('_ N 1 236855 1063000000 339039 785107 P4N5EB0Z2KX 623,33 C'), {
    esfera: 1, ptres: '236855', fonte: '1063000000', natureza: '339039', ugr: '785107', pi: 'P4N5EB0Z2KX', valor: 623.33,
  });
});

test('linha que não é do SIAFI devolve null', () => {
  assert.equal(lerLinhaContaCorrente('qualquer coisa'), null);
});
