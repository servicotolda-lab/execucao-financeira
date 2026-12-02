// Lê as abas da planilha "Execução financeira" e monta OVs, notas fiscais e CPs para importar.
// Entrada: { nomeDaAba: linhas[][] } com valores crus (número, Date ou texto), como o leitor de .xlsx entrega.
import { lerNumeroBR } from './formato.js';

const ABAS_PEDIDOS = /^(\d{4}|PMGA)$/i;
const arred = (n, c = 2) => Math.round(n * 10 ** c) / 10 ** c;
const texto = (v) => (v === null || v === undefined ? '' : v instanceof Date ? '' : String(v).trim());

export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (v instanceof Date || v === null || v === undefined) return null;
  return lerNumeroBR(String(v).replace(/US\$|R\$|\$/g, ''));
}

export function data(v) {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  const m = /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/.exec(texto(v));
  if (!m) return null;
  const ano = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${ano}-${m[2]}-${m[1]}`;
}

export function lerNE(v) {
  const m = /(\d{2,4})\s*NE\s*0*(\d{1,6})/i.exec(texto(v));
  if (!m) return null;
  const ano = m[1].length === 2 ? `20${m[1]}` : m[1];
  return `${ano}NE${m[2].padStart(6, '0')}`;
}
const todasNEs = (v) => [...texto(v).matchAll(/(\d{2,4})\s*NE\s*0*(\d{1,6})/gi)].map((m) => lerNE(m[0]));

export function lerCP(v) {
  let s = texto(v);
  const mNup = /\d{4,5}\.\d{6}\/\d{2,4}(?:-\d{2})?/.exec(s);
  const nup = mNup ? mNup[0] : null;
  if (mNup) s = s.slice(0, mNup.index) + ' ' + s.slice(mNup.index + mNup[0].length);
  const mNum = /(\d{1,3})\s*\/\s*(\d{4}|\d{2})\b/.exec(s);
  const numero = mNum ? `${Number(mNum[1])}/${mNum[2].length === 2 ? '20' + mNum[2] : mNum[2]}` : null;
  return { numero, nup };
}

function fornecedorDe(v) {
  const t = texto(v).toUpperCase();
  if (t.includes('HELIBRAS') || t.includes('HELICOPTEROS DO BRASIL')) return 'Helibras';
  if (t.includes('SAFRAN')) return 'Safran';
  return null;
}

const SITUACAO = { entregue: 'entregue', encerrado: 'entregue', parcial: 'parcial', cancelado: 'cancelado', aguardando: 'aguardando' };

export function lerPlanilha(abas, { empenhos = {} } = {}) {
  const problemas = [];
  const ovs = [];
  const resumo = {};
  const notas = new Map(); // chave fornecedor|numero
  const notaDe = (fornecedor, numero) => {
    const chave = `${fornecedor}|${numero}`;
    if (!notas.has(chave)) notas.set(chave, { numero, fornecedor, valor: null, emissao: null, cp: null, rateios: [], itens: [], somaItens: 0 });
    return notas.get(chave);
  };

  for (const [nomeAba, linhas] of Object.entries(abas)) {
    if (!ABAS_PEDIDOS.test(nomeAba.trim())) continue;
    const r = (resumo[nomeAba] = { ovs: 0, linhas: 0, totalPlanilha: 0 });
    let ov = null;
    let dentro = false;
    linhas.forEach((l, i) => {
      const linha = i + 1;
      if (texto(l?.[0]).toLowerCase() === 'nomenclatura') { dentro = true; ov = null; return; }
      if (!dentro || !l || l.every((c) => texto(c) === '' && !(c instanceof Date) && typeof c !== 'number')) return;
      const nome = texto(l[0]);
      if (!nome) return;
      const numeroOV = texto(l[7]);
      if (numeroOV || !ov) {
        const ptax = num(l[8]);
        ov = { aba: nomeAba, numero: numeroOV || `${nomeAba} linha ${linha}`, fornecedor: fornecedorDe(l[9]),
          ptax: ptax && ptax > 0 && ptax < 20 ? ptax : null, moeda: 'BRL', linhas: [] };
        if (!numeroOV) problemas.push(`Aba ${nomeAba}, linha ${linha}: OV sem número (CT/OV); criada como "${ov.numero}".`);
        if (!ov.fornecedor) problemas.push(`Aba ${nomeAba}, linha ${linha}: empresa "${texto(l[9])}" não reconhecida; OV não importada.`);
        if (ov.ptax && num(l[4]) !== null) ov.moeda = 'USD';
        ovs.push(ov);
        r.ovs++;
      }
      r.linhas++;
      const totalR = num(l[6]);
      if (totalR !== null) r.totalPlanilha = arred(r.totalPlanilha + totalR);
      let quantidade = num(l[2]);
      if (!(quantidade > 0)) {
        problemas.push(`Aba ${nomeAba}, linha ${linha} (${nome}): quantidade "${texto(l[2])}" ilegível; gravada como 1 — corrija.`);
        quantidade = 1;
      }
      // Unitário e total como digitados na planilha (U$ para OV em dólar; R$ para OV em real).
      let unit = ov.moeda === 'USD' ? num(l[3]) : num(l[5]);
      let totalMoeda = ov.moeda === 'USD' ? num(l[4]) : totalR;
      if (ov.moeda === 'USD' && totalMoeda === null && totalR !== null) totalMoeda = arred(totalR / ov.ptax, 4);
      if (totalMoeda === null && unit !== null) totalMoeda = arred(unit * quantidade, 4);
      if (unit === null) unit = totalMoeda === null ? 0 : arred(totalMoeda / quantidade, 4);
      const status = SITUACAO[texto(l[21]).toLowerCase().replace(/[^a-z]/g, '')] || 'aguardando';
      const pn = texto(l[1]);
      const item = {
        linha, pn: pn && pn !== '-' ? pn.split('/')[0].trim() : null, nomenclatura: nome, quantidade,
        preco_unit_moeda: unit, impostos_moeda: 0, total_moeda: totalMoeda, total_planilha: totalR,
        empenho: lerNE(l[17]) || lerNE(l[16]), situacao: status, previsao_entrega: data(l[10]),
        obs: [texto(l[20]), pn.includes('/') ? `PN alternativo: ${pn}` : ''].filter(Boolean).join(' · ') || null,
      };
      ov.linhas.push(item);

      // Nota fiscal citada na linha
      const nfs = texto(l[11]).split(/\s*[-;,]\s*|\s+\/\s+/).map((x) => x.replace(/\s/g, '')).filter(Boolean);
      if (nfs.length === 1 && ov.fornecedor) {
        const nota = notaDe(ov.fornecedor, nfs[0]);
        const qtdEnt = num(l[12]);
        const valor = num(l[13]);
        nota.emissao ||= data(l[14]);
        nota.itens.push({ ov: ov.numero, aba: nomeAba, linha, quantidade: qtdEnt > 0 ? qtdEnt : status === 'entregue' ? quantidade : null, valor });
        if (valor !== null) nota.somaItens = arred(nota.somaItens + valor);
      } else if (nfs.length > 1) {
        problemas.push(`Aba ${nomeAba}, linha ${linha} (${nome}): várias notas na mesma célula (${texto(l[11])}); ligue o item às notas manualmente.`);
        if (ov.fornecedor) for (const nf of nfs) notaDe(ov.fornecedor, nf);
      }
    });
  }

  // Controle de CP
  const cps = new Map();
  const abaCP = Object.entries(abas).find(([n]) => /controle de cp/i.test(n))?.[1] || [];
  let cpAtual = null;
  let dataAtual = null;
  abaCP.forEach((l, i) => {
    if (i === 0) return;
    const linha = i + 1;
    if (!l || l.every((c) => texto(c) === '' && typeof c !== 'number' && !(c instanceof Date))) { cpAtual = null; dataAtual = null; return; }
    if (texto(l[0])) {
      const { numero, nup } = lerCP(l[0]);
      if (numero) {
        cpAtual = numero;
        dataAtual = data(l[4]) || null;
        if (!cps.has(numero)) cps.set(numero, { numero, nup, data: dataAtual });
      } else problemas.push(`Controle de CP, linha ${linha}: não consegui ler o número da CP em "${texto(l[0])}".`);
    }
    const numeroNota = texto(l[1]);
    if (!numeroNota) return;
    const valor = num(l[2]);
    const nesColuna = todasNEs(l[3]);
    const nesObs = todasNEs(l[5]);
    const conhecidas = [...nesColuna, ...nesObs].filter((ne) => empenhos[ne]);
    const fornecedores = [...new Set(conhecidas.map((ne) => empenhos[ne].fornecedor))];
    let fornecedor = fornecedores.length === 1 ? fornecedores[0] : null;
    if (!fornecedor) {
      const achadas = [...notas.values()].filter((n) => n.numero === numeroNota);
      if (achadas.length === 1) fornecedor = achadas[0].fornecedor;
    }
    if (!fornecedor) {
      problemas.push(`Controle de CP, linha ${linha}: nota ${numeroNota} (${texto(l[3]) || 'sem empenho'}) — fornecedor desconhecido (empenho não cadastrado); nota não importada.`);
      return;
    }
    const nota = notaDe(fornecedor, numeroNota);
    nota.valor = valor;
    nota.cp = cpAtual;
    if (nesColuna.length === 1 && nesObs.length === 0 && empenhos[nesColuna[0]]) {
      nota.rateios = [{ empenho: nesColuna[0], valor }];
      nota.tipo = empenhos[nesColuna[0]].natureza === '339039' ? 'servico' : 'material';
    } else {
      const motivo = nesColuna.some((ne) => !empenhos[ne]) ? 'empenho não cadastrado' : 'paga com mais de um empenho';
      problemas.push(`Controle de CP, linha ${linha}: nota ${numeroNota} (${[texto(l[3]), texto(l[5])].filter(Boolean).join(' ')}) — ${motivo}; faça o rateio na tela da nota.`);
    }
  });

  const listaNotas = [...notas.values()].map((n) => ({ ...n, valor: n.valor ?? (n.somaItens || null), tipo: n.tipo || 'material' }));
  for (const n of listaNotas) if (!n.valor) problemas.push(`Nota ${n.numero} (${n.fornecedor}): sem valor na planilha; informe o valor na tela da nota.`);
  return { ovs: ovs.filter((o) => o.fornecedor), notas: listaNotas, cps: [...cps.values()], problemas, resumo };
}
