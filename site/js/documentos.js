// Documentos que acompanham cada nota fiscal (Manual de Procedimentos — POP 01, item 13).
export function documentosExigidos({ tipo, taquari }) {
  const lista = [{ chave: 'nota_fiscal', nome: 'Nota Fiscal (DANFE) impressa' }];
  if (tipo === 'servico') {
    lista.push({ chave: 'certificado_servico', nome: 'Certificado de Prestação de Serviço no verso (assinatura do Imediato)' });
  } else {
    lista.push({ chave: 'certificado_bens', nome: 'Certificado de Recebimento de Bens no verso da 1ª página' });
    lista.push({ chave: 'terd', nome: 'TERD — Fiscal Técnico e Gestor do Contrato' });
  }
  lista.push(
    { chave: 'nota_empenho', nome: 'Nota de Empenho impressa do SIAFI (frente e verso)' },
    { chave: 'autorizacao_uso', nome: 'Autorização de Uso da NF-e (Portal da NF-e, pela chave de acesso)' },
    { chave: 'simples', nome: 'Consulta Optante pelo Simples Nacional' });
  if (taquari) lista.push(
    { chave: 'termo_justificativa_taquari', nome: 'Termo de Justificativa para Aquisição de Material (Taquari)' },
    { chave: 'justificativa_administrativa_taquari', nome: 'Justificativa Administrativa — Execução de Empenhos (Taquari)' });
  lista.push({ chave: 'justificativa', nome: 'Justificativa (uma por empresa na CP)' });
  return lista;
}
