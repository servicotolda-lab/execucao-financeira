// Gera os documentos da certificação (TERD, certificados, justificativa) a partir dos modelos .odt da pasta modelos/.
// Os modelos não têm nomes nem CPFs: eles vêm do cadastro de Assinantes, que só quem tem login enxerga.
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const moeda = (n) => `R$ ${Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dataBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const cnpjBR = (c) => (c && c.length === 14 ? c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : c || '');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const mesAno = (d) => `     de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;

export function valoresDocumento({ nota, fornecedor, contrato, empenhos, itens = [], assinantes = [], hoje = new Date() }) {
  const v = {
    DATA_EXTENSO: mesAno(hoje), CONTRATO: contrato?.numero || '', OBJETO: contrato?.objeto || '', CONTRATADO: fornecedor?.razao_social || fornecedor?.nome || '', EMPRESA: fornecedor?.razao_social || fornecedor?.nome || '',
    EMPENHOS: empenhos.join(' / '), NOTAS: nota.numero, NF: nota.numero, VALOR: moeda(nota.valor), EMISSAO: dataBR(nota.emissao), CNPJ: cnpjBR(nota.cnpj_emissor),
    DOC_ORIGEM: `NF ${nota.numero}`,
    DESCRICAO_SERVICO: itens.map((i) => `${i.nomenclatura || ''}${i.pn ? ` (PN ${i.pn})` : ''} — ${Number(i.quantidade).toLocaleString('pt-BR')} un.`).join('; '),
  };
  for (const a of assinantes) {
    const p = a.funcao.toUpperCase();
    v[`${p}_NOME`] = a.nome || ''; v[`${p}_POSTO`] = a.posto || ''; v[`${p}_CPF`] = a.cpf || ''; v[`${p}_CARGO`] = a.cargo || '';
  }
  for (const k of ['NOME', 'POSTO']) v[`ORDENADOR_CI_${k}`] = v[`ORDENADOR_${k}`] ?? '';
  for (const k of ['NOME', 'POSTO', 'CPF']) v[`ORDENADOR_${k}`] = v[`ORDENADOR_${k}`] ?? '';
  return v;
}

export function preencherXML(xml, valores, linhas = null) {
  let x = xml;
  if (linhas) {
    x = x.replace(/<table:table-row\b[^>]*>(?:(?!<table:table-row\b).)*?\{\{NF\}\}.*?<\/table:table-row>/s,
      (linha) => linhas.map((l) => linha.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in l ? esc(l[k]) : m))).join(''));
  }
  return x.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => esc(valores[k] ?? ''));
}

export async function gerarODT(modelo, valores, linhas = null) {
  const JSZip = (await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
  const zip = await JSZip.loadAsync(await (await fetch(`modelos/${modelo}`)).arrayBuffer());
  zip.file('mimetype', await zip.file('mimetype').async('string'), { compression: 'STORE' });
  for (const nome of ['content.xml', 'styles.xml']) zip.file(nome, preencherXML(await zip.file(nome).async('string'), valores, nome === 'content.xml' ? linhas : null));
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.oasis.opendocument.text', compression: 'DEFLATE' });
}

export function baixar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
