// Pequenos auxiliares de tela.
export const $ = (sel, raiz = document) => raiz.querySelector(sel);

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) {
    if (f === null || f === undefined || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

export function aviso(mensagem, tipo = 'ok') {
  const caixa = h('div', { class: `aviso aviso-${tipo}`, role: 'status' }, mensagem);
  document.body.append(caixa);
  setTimeout(() => caixa.remove(), tipo === 'erro' ? 7000 : 3500);
}

export async function tentar(fn, sucesso) {
  try {
    const r = await fn();
    if (sucesso) aviso(sucesso);
    return r;
  } catch (e) {
    aviso(e.message || String(e), 'erro');
    return undefined;
  }
}

export function classeValor(n) {
  return Number(n) < 0 ? 'negativo' : '';
}
