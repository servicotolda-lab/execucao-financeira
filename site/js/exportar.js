import JSZip from 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm';
import { listar } from './api.js';
import { paraCSV } from './csv.js';
import { aviso } from './ui.js';

const TABELAS = ['origens', 'ptres', 'fornecedores', 'fornecedor_cnpjs', 'contratos', 'projetos', 'itens',
  'celulas_credito', 'solemps', 'empenhos', 'empenho_celulas', 'empenho_lancamentos',
  'ovs', 'ov_linhas', 'cps', 'notas_fiscais', 'nota_linhas', 'nota_rateios', 'perfis', 'auditoria'];

export async function exportarTudo() {
  try {
    aviso('Preparando a cópia…');
    const zip = new JSZip();
    for (const t of TABELAS) zip.file(`${t}.csv`, paraCSV(await listar(t)));
    const blob = await zip.generateAsync({ type: 'blob' });
    const hoje = new Date().toISOString().slice(0, 10);
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `copia-execucao-financeira-${hoje}.zip` });
    a.click();
    URL.revokeObjectURL(a.href);
    aviso('Cópia baixada. Guarde no Google Drive.');
  } catch (e) {
    aviso(e.message || String(e), 'erro');
  }
}
