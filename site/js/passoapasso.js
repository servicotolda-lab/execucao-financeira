// Mostra o passo a passo de um registro: o que já foi feito, o próximo passo e como fazer cada um.
import { h } from './ui.js';
import { salvar } from './api.js';
import { passosDoProcesso, progresso } from './passos.js';

export function montarPassos(caixa, { processo, contexto = {}, registro, tabela, aoMudar = () => {} }) {
  const lista = passosDoProcesso(processo, contexto);
  const feitos = { ...(registro.passos || {}) };
  const desenhar = () => {
    const p = progresso(lista, feitos);
    const perc = p.total ? (100 * p.feitos) / p.total : 0;
    caixa.replaceChildren(h('div', { class: 'passos' },
      h('div', { class: 'passos-topo' }, h('strong', {}, 'Passo a passo'), h('span', {}, `${p.feitos} de ${p.total} feitos`)),
      h('div', { class: 'progresso' }, h('span', { style: `width:${perc}%` }), h('em', {}, `${Math.round(perc)}%`)),
      p.proximo ? h('p', { class: 'passo-proximo' }, h('strong', {}, 'Próximo: '), p.proximo.titulo) : h('p', { class: 'passo-proximo' }, h('strong', {}, 'Tudo feito.')),
      h('ol', {}, lista.map((s) => h('li', { class: `${feitos[s.id]?.feito ? 'feito' : ''}${p.proximo?.id === s.id ? ' atual' : ''}` },
        h('label', {}, h('input', { type: 'checkbox', checked: !!feitos[s.id]?.feito, onchange: async (e) => {
          feitos[s.id] = e.target.checked ? { feito: true, em: new Date().toISOString().slice(0, 10) } : { feito: false };
          desenhar();
          await salvar(tabela, { id: registro.id, passos: feitos });
          aoMudar(feitos);
        } }), h('span', {}, s.titulo, feitos[s.id]?.em && feitos[s.id]?.feito ? h('small', {}, ` (feito em ${feitos[s.id].em.split('-').reverse().join('/')})`) : '')),
        h('details', { open: p.proximo?.id === s.id }, h('summary', {}, 'Como fazer'), h('p', {}, s.como)))))));
  };
  desenhar();
}
