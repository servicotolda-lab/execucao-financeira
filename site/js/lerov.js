// Lê o texto de uma OV ou cotação (Helibras e parecidas) já extraído do PDF, inclusive por OCR.
// Devolve os itens para conferência: nada é salvo sem a pessoa revisar.

const VALOR = '(\\d{1,3}(?:\\.\\d{3})*,\\d{2})';
const num = (s) => Number(String(s).replace(/\./g, '').replace(',', '.'));
const dataISO = (s) => { const [d, m, a] = s.split('.'); return `${a}-${m}-${d}`; };

const RE_INICIO = /^(\d+(?:,\d+)?)\s+([A-Za-z]{1,3})\s+(\d{2}\.\d{2}\.\d{4})\s+(.+)$/;
const RE_ITEM = new RegExp(`^(\\d{1,5})\\s+(\\S+)\\s+${VALOR}\\s*\\S*\\s+${VALOR}$`);
const RE_MONTANTE = new RegExp(`^Montante\\s+${VALOR}$`);

export function lerTextoOV(texto) {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const tudo = linhas.join('\n');
  const tipo = /Or[çc]amento|Validade da cota/i.test(tudo) ? 'cotacao' : 'ov';
  const cab = tudo.match(/(\d{5,})\s*\/\s*(\d{2}\.\d{2}\.\d{4})/);
  const validade = tudo.match(/Validade da cota\S*\s*:?\s*(\d{2}\.\d{2}\.\d{4})/i);
  const moeda = /\bEUR\b/.test(tudo) && !/\bUSD\b/.test(tudo) ? 'EUR' : /\bUSD\b/.test(tudo) ? 'USD' : 'BRL';
  const totalCom = tudo.match(new RegExp(`Montante total c\\/?impostos\\s*:?\\s*${VALOR}`, 'i'));
  const totalSem = tudo.match(new RegExp(`Montante sem impostos\\s*:?\\s*${VALOR}`, 'i'));

  const itens = [];
  let atual = null;
  for (const l of linhas) {
    const ini = l.match(RE_INICIO);
    if (ini) {
      atual = { item_numero: null, quantidade: num(ini[1]), unidade: ini[2].toUpperCase(), previsao: dataISO(ini[3]), designacao: ini[4].trim(),
        ref_encomendada: null, ref_confirmada: null, preco_unit: null, total_sem_impostos: null, montante: null };
      continue;
    }
    if (!atual) continue;
    const it = l.match(RE_ITEM);
    if (it && atual.item_numero === null) {
      Object.assign(atual, { item_numero: it[1], ref_confirmada: it[2], preco_unit: num(it[3]), total_sem_impostos: num(it[4]) });
      continue;
    }
    if (atual.ref_encomendada === null && atual.item_numero === null && /^\S+$/.test(l)) { atual.ref_encomendada = l; continue; }
    const mon = l.match(RE_MONTANTE);
    if (mon) { atual.montante = num(mon[1]); itens.push(atual); atual = null; }
  }
  return {
    tipo, numero: cab ? cab[1] : null, data: cab ? dataISO(cab[2]) : null, validade: validade ? dataISO(validade[1]) : null, moeda,
    itens, total_sem_impostos: totalSem ? num(totalSem[1]) : null, total_com_impostos: totalCom ? num(totalCom[1]) : null,
  };
}
