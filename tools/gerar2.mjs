import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { lerPlanilha } from '/home/claude/execucao-financeira/site/js/importar.js';
const ids = JSON.parse(readFileSync('ids.json', 'utf8'));
const abas = JSON.parse(readFileSync('planilha.json', 'utf8'));
const NAT = { '2024NE004638': '339039', '2025NE002991': '339039', '2025NE003390': '339039', '2026NE000981': '339039', '2026NE000984': '339039' };
const FORN_S = ['2024NE000373', '2024NE003022', '2024NE004638', '2025NE003390', '2026NE000984', '2026NE000985'];
const empenhos = Object.fromEntries(Object.keys(ids.e).map((n) => [n, { fornecedor: FORN_S.includes(n) ? 'Safran' : 'Helibras', natureza: NAT[n] || '339030' }]));
const r = lerPlanilha(abas, { empenhos });
const q = (v) => (v === null || v === undefined ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const u = (x) => (x ? `'${x}'` : 'null');
const MARCA = 'Importado da planilha em 02/12/2026';
const blocos = [];
const vals = (tabela, cols, linhas) => { if (linhas.length) blocos.push(`insert into public.${tabela} (${cols}) values\n${linhas.map((l) => `(${l.join(',')})`).join(',\n')};`); };
const itemId = new Map();
for (const ov of r.ovs) for (const l of ov.linhas) if (l.pn && !itemId.has(l.pn.toUpperCase())) itemId.set(l.pn.toUpperCase(), { id: randomUUID(), pn: l.pn, nom: l.nomenclatura });
vals('itens', 'id,pn,nomenclatura', [...itemId.values()].map((i) => [u(i.id), q(i.pn), q(i.nom)]));
const cpId = {};
vals('cps', 'id,numero,nup,data,situacao', r.cps.map((c) => { cpId[c.numero] = randomUUID(); return [u(cpId[c.numero]), q(c.numero), q(c.nup), c.data ? q(c.data) : 'current_date', "'enviada'"]; }));
const linhaId = {}; const ovRows = []; const linRows = [];
for (const ov of r.ovs) {
  const id = randomUUID();
  ovRows.push([u(id), q(ov.numero), u(ids.f[ov.fornecedor]), q(ov.moeda), ov.moeda === 'BRL' ? 'null' : q(ov.ptax), q(`${MARCA} (aba ${ov.aba})`)]);
  for (const l of ov.linhas) {
    const lid = randomUUID(); linhaId[`${ov.aba}|${l.linha}`] = lid;
    linRows.push([u(lid), u(id), l.pn ? u(itemId.get(l.pn.toUpperCase()).id) : 'null', l.pn ? 'null' : q(l.nomenclatura), l.quantidade, l.preco_unit_moeda,
      q(l.total_moeda), u(ids.e[l.empenho]), q(l.situacao), q(l.previsao_entrega), q(l.obs)]);
  }
}
vals('ovs', 'id,numero,fornecedor_id,moeda,ptax,obs', ovRows);
vals('ov_linhas', 'id,ov_id,item_id,descricao,quantidade,preco_unit_moeda,total_moeda,empenho_reservado_id,situacao,previsao_entrega,obs', linRows);
const nRows = [], nlRows = [], rRows = [];
for (const n of r.notas) {
  if (!(n.valor > 0)) continue;
  const id = randomUUID();
  nRows.push([u(id), q(n.numero), u(ids.f[n.fornecedor]), q(n.emissao), n.valor, q(n.tipo), n.cp ? u(cpId[n.cp]) : 'null']);
  for (const i of n.itens) if (i.quantidade > 0 && linhaId[`${i.aba}|${i.linha}`]) nlRows.push([u(id), u(linhaId[`${i.aba}|${i.linha}`]), i.quantidade, q(i.valor)]);
  for (const ra of n.rateios) if (ids.e[ra.empenho]) rRows.push([u(id), u(ids.e[ra.empenho]), ra.valor]);
}
vals('notas_fiscais', 'id,numero,fornecedor_id,emissao,valor,tipo,cp_id', nRows);
vals('nota_linhas', 'nota_id,ov_linha_id,quantidade,valor', nlRows);
vals('nota_rateios', 'nota_id,empenho_id,valor', rRows);
blocos.push(`update public.notas_fiscais set obs = '${MARCA}' where obs is null;\nupdate public.cps set obs = '${MARCA}' where obs is null;`);
writeFileSync('carga.sql', blocos.join('\n') + '\n');
writeFileSync('/home/claude/execucao-financeira/sql/migrations/012_carga_planilha.sql', `-- 012 — Carga da planilha "Execução financeira" (abas de pedidos e Controle de CP), 02/12/2026.\n${blocos.join('\n')}\n`);
console.log({ itens: itemId.size, cps: r.cps.length, ovs: ovRows.length, linhas: linRows.length, notas: nRows.length, notaLinhas: nlRows.length, rateios: rRows.length,
  somaNotas: Math.round(nRows.reduce((t, n) => t + n[4], 0) * 100) / 100, somaLinhasPlanilha: Object.values(r.resumo).reduce((t, x) => t + x.totalPlanilha, 0).toFixed(2) });
