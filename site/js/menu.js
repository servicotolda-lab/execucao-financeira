import { h } from './ui.js';
import { sair } from './api.js';

const PAGINAS = [
  ['painel', 'Painel'], ['creditos', 'Créditos'], ['solemps', 'SOLEMP'], ['empenhos', 'Empenhos'], ['ovs', 'OVs'],
  ['notas', 'Notas fiscais'], ['cps', 'CP'], ['rastreio', 'Rastreio'], ['cadastros', 'Cadastros'],
];

export function montarMenu(paginaAtual, perfil) {
  const links = PAGINAS.map(([p, nome]) =>
    h('a', { href: `${p}.html`, class: p === paginaAtual ? 'ativo' : '' }, nome));
  if (perfil.papel === 'admin')
    links.push(h('a', { href: 'usuarios.html', class: paginaAtual === 'usuarios' ? 'ativo' : '' }, 'Usuários'));
  const topo = h('header', { class: 'topo' },
    h('div', { class: 'marca' }, 'Execução Financeira', h('small', {}, 'EsqdHU-51')),
    h('nav', {}, links),
    h('div', { class: 'usuario' }, perfil.nome, h('button', { class: 'link', onclick: sair }, 'Sair')));
  document.body.prepend(topo);
}
