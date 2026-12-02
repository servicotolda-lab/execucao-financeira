import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerCampo, mostrarCampo, validarObrigatorios } from '../site/js/campos.js';

test('lerCampo converte o que foi digitado para o banco', () => {
  assert.equal(lerCampo({ tipo: 'numero' }, '1.081,50'), 1081.5);
  assert.equal(lerCampo({ tipo: 'numero' }, ''), null);
  assert.equal(lerCampo({ tipo: 'data' }, '05/03/2026'), '2026-03-05');
  assert.equal(lerCampo({ tipo: 'sim_nao' }, 'true'), true);
  assert.equal(lerCampo({ tipo: 'texto' }, '  ABC  '), 'ABC');
  assert.equal(lerCampo({ tipo: 'texto' }, '   '), null);
  assert.equal(lerCampo({ tipo: 'cnpj' }, '20.367.629/0001-81'), '20367629000181');
});

test('mostrarCampo formata para a tela', () => {
  assert.equal(mostrarCampo({ tipo: 'numero', casas: 4 }, 5.15), '5,1500');
  assert.equal(mostrarCampo({ tipo: 'data' }, '2026-03-05'), '05/03/2026');
  assert.equal(mostrarCampo({ tipo: 'sim_nao' }, true), 'Sim');
  assert.equal(mostrarCampo({ tipo: 'cnpj' }, '20367629000181'), '20.367.629/0001-81');
});

test('validarObrigatorios lista os rótulos faltando', () => {
  const campos = [{ nome: 'a', rotulo: 'Nome', obrigatorio: true }, { nome: 'b', rotulo: 'Obs' }];
  assert.deepEqual(validarObrigatorios(campos, { a: null, b: null }), ['Nome']);
  assert.deepEqual(validarObrigatorios(campos, { a: 'x' }), []);
});
