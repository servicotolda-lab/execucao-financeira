// Lista + formulário genérico para cadastros simples.
import { h, aviso, tentar } from './ui.js';
import { listar, salvar, excluir } from './api.js';
import { lerCampo, mostrarCampo, validarObrigatorios } from './campos.js';

async function opcoesDe(campo) {
  if (typeof campo.opcoes === 'function') return campo.opcoes();
  return campo.opcoes || [];
}

function entrada(campo, valor, opcoes) {
  const id = `campo-${campo.nome}`;
  let controle;
  if (campo.tipo === 'lista') {
    controle = h('select', { id }, h('option', { value: '' }, '— escolha —'),
      opcoes.map((o) => h('option', { value: o.valor, selected: String(o.valor) === String(valor ?? '') }, o.rotulo)));
  } else if (campo.tipo === 'sim_nao') {
    controle = h('select', { id }, h('option', { value: 'false', selected: !valor }, 'Não'),
      h('option', { value: 'true', selected: !!valor }, 'Sim'));
  } else if (campo.tipo === 'texto_longo') {
    controle = h('textarea', { id }, valor ?? '');
  } else {
    controle = h('input', {
      id, value: mostrarCampo(campo, valor),
      placeholder: campo.tipo === 'data' ? 'dd/mm/aaaa' : campo.exemplo || '',
      inputmode: campo.tipo === 'numero' ? 'decimal' : null,
    });
  }
  return h('label', { style: campo.largo ? 'grid-column: 1 / -1' : null },
    campo.rotulo + (campo.obrigatorio ? ' *' : ''), controle);
}

export async function montarCadastro(raiz, cfg) {
  const { tabela, titulo, chave = 'id', campos, ordem, ajuda, colunas } = cfg;
  const listaCampos = colunas || campos.filter((c) => !c.soFormulario);
  let registros = [];
  const opcoes = {};
  for (const c of campos) if (c.tipo === 'lista') opcoes[c.nome] = await opcoesDe(c);
  const rotuloOpcao = (c, v) => (opcoes[c.nome] || []).find((o) => String(o.valor) === String(v))?.rotulo ?? '';

  raiz.replaceChildren();
  const formArea = h('div', { class: 'cartao' });
  const tabelaArea = h('div', { class: 'tabela-rolagem' });
  raiz.append(h('h2', {}, titulo), ajuda ? h('p', { class: 'ajuda' }, ajuda) : null, formArea, tabelaArea);

  function abrirForm(reg = {}) {
    const grade = h('div', { class: 'grade' }, campos.map((c) => entrada(c, reg[c.nome], opcoes[c.nome] || [])));
    const btSalvar = h('button', {
      onclick: async () => {
        const novo = { ...(reg[chave] !== undefined ? { [chave]: reg[chave] } : {}) };
        for (const c of campos) novo[c.nome] = lerCampo(c, formArea.querySelector(`#campo-${c.nome}`).value);
        const faltando = validarObrigatorios(campos, novo);
        if (faltando.length) return aviso(`Preencha: ${faltando.join(', ')}`, 'erro');
        for (const c of campos) {
          const texto = formArea.querySelector(`#campo-${c.nome}`).value.trim();
          if (texto && novo[c.nome] === null && (c.tipo === 'numero' || c.tipo === 'data'))
            return aviso(`"${c.rotulo}" está em formato inválido${c.tipo === 'data' ? ' (use dd/mm/aaaa)' : ' (ex.: 1.234,56)'}.`, 'erro');
        }
        if (chave !== 'id' && reg[chave] === undefined) {
          // chave natural (ex.: código do PTRES): inserir
          const r = await tentar(() => salvar(tabela, novo, '__novo__'), 'Salvo.');
          if (r) { cfg.aoSalvar?.(r); await recarregar(); abrirForm(); }
          return;
        }
        const r = await tentar(() => salvar(tabela, novo, chave), 'Salvo.');
        if (r) { cfg.aoSalvar?.(r); await recarregar(); abrirForm(); }
      },
    }, reg[chave] !== undefined ? 'Salvar alterações' : 'Adicionar');
    const acoes = h('div', { class: 'acoes' }, btSalvar,
      reg[chave] !== undefined ? h('button', { class: 'secundario', onclick: () => abrirForm() }, 'Cancelar') : null,
      reg[chave] !== undefined ? h('button', {
        class: 'perigo',
        onclick: async () => {
          if (!confirm('Apagar este registro? Esta ação não pode ser desfeita.')) return;
          const ok = await tentar(() => excluir(tabela, reg[chave], chave), 'Apagado.');
          if (ok !== undefined) { await recarregar(); abrirForm(); }
        },
      }, 'Apagar') : null);
    formArea.replaceChildren(h('strong', {}, reg[chave] !== undefined ? 'Editando' : 'Novo registro'), grade, acoes);
  }

  function desenhar() {
    if (!registros.length) return tabelaArea.replaceChildren(h('div', { class: 'vazio' }, 'Nenhum registro ainda.'));
    tabelaArea.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, listaCampos.map((c) => h('th', { class: c.tipo === 'numero' ? 'num' : '' }, c.rotulo)))),
      h('tbody', {}, registros.map((r) => h('tr', { class: 'clicavel', onclick: () => abrirForm(r) },
        listaCampos.map((c) => h('td', { class: c.tipo === 'numero' ? 'num' : '' },
          c.tipo === 'lista' ? rotuloOpcao(c, r[c.nome]) : mostrarCampo(c, r[c.nome]))))))));
  }

  async function recarregar() {
    registros = (await tentar(() => listar(tabela, { ordem: ordem || chave }))) || [];
    desenhar();
  }

  abrirForm();
  await recarregar();
}
