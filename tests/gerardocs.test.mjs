import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesAno, valoresDocumento, preencherXML } from '../site/js/gerardocs.js';

const assinantes = [{ funcao: 'fiscal_tecnico', nome: 'FULANO', posto: 'Primeiro-Tenente', cpf: '111' }, { funcao: 'ordenador', nome: 'BELTRANO', posto: 'Capitão de Fragata', cpf: null }];
const base = { nota: { numero: '81767', valor: 448.13, emissao: '2026-09-25', cnpj_emissor: '20367629000696', tipo: 'material' },
  fornecedor: { razao_social: 'HELICÓPTEROS DO BRASIL S/A – HELIBRAS LTDA' }, contrato: { numero: '85810/2022-002/00', objeto: 'Contratação da Helibras' },
  empenhos: ['2025NE002943', '2024NE000408'], itens: [{ nomenclatura: 'JUNTA', pn: 'R18-20B9', quantidade: 6 }], assinantes, hoje: new Date(2026, 11, 2) };

test('mês e ano por extenso, com o dia em branco para preencher na assinatura', () => {
  assert.equal(mesAno(new Date(2026, 9, 5)), '     de Outubro de 2026');
});

test('valores do TERD, certificado e justificativa', () => {
  const v = valoresDocumento(base);
  assert.equal(v.CONTRATO, '85810/2022-002/00');
  assert.equal(v.EMPENHOS, '2025NE002943 / 2024NE000408');
  assert.equal(v.NOTAS, '81767');
  assert.equal(v.VALOR, 'R$ 448,13');
  assert.equal(v.CNPJ, '20.367.629/0006-96');
  assert.equal(v.EMISSAO, '25/09/2026');
  assert.equal(v.DOC_ORIGEM, 'NF 81767');
  assert.equal(v.DESCRICAO_SERVICO, 'JUNTA (PN R18-20B9) — 6 un.');
  assert.equal(v.FISCAL_TECNICO_NOME, 'FULANO');
  assert.equal(v.ORDENADOR_CI_NOME, 'BELTRANO');
  assert.equal(v.ORDENADOR_CPF, '');
  assert.equal(v.DATA_EXTENSO, '     de Dezembro de 2026');
});

test('preencher o XML: troca marcadores, escapa caracteres e repete a linha da tabela para várias notas', () => {
  const xml = '<t><table:table-row><c>{{NF}}</c><c>{{VALOR}}</c></table:table-row><p>{{EMPRESA}} {{NADA}}</p></t>';
  const r = preencherXML(xml, { EMPRESA: 'A & B' }, [{ NF: '1', VALOR: 'R$ 1,00' }, { NF: '2', VALOR: 'R$ 2,00' }]);
  assert.equal(r, '<t><table:table-row><c>1</c><c>R$ 1,00</c></table:table-row><table:table-row><c>2</c><c>R$ 2,00</c></table:table-row><p>A &amp; B </p></t>');
});
