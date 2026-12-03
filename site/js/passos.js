// Passo a passo de cada processo (SOLEMP, nota fiscal, CP). Texto montado a partir dos guias revisados com o Renan.
// "como" explica o que fazer; "so" (opcional) diz quando o passo existe.

export const PASSOS = {
  solemp: [
    { id: 'credito', titulo: 'Ver se existe crédito disponível (SIAFI)', como: 'SIAFI Web → SIAFI do ano → código de acesso. Comando >mudaug e marcar X na UG 785810. Comando >conrazao com UG 785810, gestão 00001, conta 622110000, mês atual e opção 1. Procure as linhas da UGR 785900 (PTRES, fonte, natureza, PI e saldo). Lance a célula em Créditos se ainda não estiver lá.' },
    { id: 'tcu', titulo: 'Tirar a certidão consolidada do TCU', como: 'certidoes-apf.apps.tcu.gov.br → Consulta Consolidada de Pessoa Jurídica → CNPJ do fornecedor → Consultar → Baixar PDF. Se aparecer que algum sistema (ex.: CNJ) está indisponível, clique em "Consultar manualmente" e salve a certidão do CNJ em PDF.' },
    { id: 'sicaf', titulo: 'Tirar o SICAF', como: 'No Comprasnet, consultar a situação do fornecedor no SICAF e salvar em PDF. A validade vem escrita em cada certidão (normalmente 3 meses).' },
    { id: 'safin', titulo: 'Montar a SOLEMP no SAFIN', como: 'safin.mb → Financeiro → Execução → Solicitação de Empenho. Se já existe SOLEMP do mesmo fornecedor no ano, abra e use Copiar (no início do ano o SAFIN zera e é preciso preencher tudo). OM 85900, Depto/Setor 002 (Manutenção), tipo de empenho, modalidade, CNPJ, contrato + NUP. Finalidade: texto de serviço ou de material terminando com o texto do PTRES (236885 = aprestamento das forças navais; 236855 = salvaguarda da vida humana no mar). Item: Buscar Meta do PAR, classificação Estoque, UF UN, quantidade e preço. Salvar.' },
    { id: 'anexos', titulo: 'Anexar as certidões e encaminhar', como: 'Anexo → TCU + SICAF (+ CNJ só quando o TCU não fez tudo) → Fechar. Encaminhar → "ao Gerente de Crédito?" → Sim.' },
    { id: 'celula', titulo: 'Gerente de Crédito insere a célula', como: 'Outro militar, perfil Gerente de Crédito (UGR): Trâmite → SOLEMP → Provisionamento de SOLEMP → selecionar → Inserir Célula de Crédito. Ligue aqui a mesma célula na SOLEMP (campo "Célula de crédito").' },
    { id: 'imediato', titulo: 'Imediato assina', como: 'A SOLEMP segue para o Imediato assinar. Acompanhe no SAFIN.' },
    { id: 'ne', titulo: 'Centro de Intendência emite a NE — registrar aqui', como: 'Quando o CeIMRG emitir, consulte o número da NE no SIAFI e cadastre o empenho em Empenhos, escolhendo esta SOLEMP. A SOLEMP passa sozinha para "empenhada".' },
  ],
  nota: [
    { id: 'lancar', titulo: 'Lançar a nota e os itens que chegaram', como: 'Em Notas fiscais → Nova nota: fornecedor, CNPJ de quem emitiu, número, data, valor e tipo. Em "Receber pelo PN", digite cada PN da nota, escolha a OV e diga quanto veio. O que falta continua aberto na OV.' },
    { id: 'rateio', titulo: 'Escolher a(s) NE que vão pagar', como: 'Na parte de rateio da nota, escolha o empenho (ou divida entre vários). A soma tem que fechar com o valor da nota. A NE prevista na OV é só sugestão: pode usar outra se for melhor.' },
    { id: 'danfe', titulo: 'Imprimir o DANFE e a autorização de uso', como: 'Imprima a nota (DANFE). No Portal da Nota Fiscal Eletrônica, consulte a chave de acesso e imprima a autorização de uso da NF-e.' },
    { id: 'cert_bens', so: (c) => c.tipo !== 'servico', titulo: 'Certificado de Recebimento de Bens (verso do DANFE)', como: 'Clique em "Certificado de Recebimento de Bens" abaixo: sai preenchido. Imprima no verso do DANFE e colha as assinaturas na ordem: Fiel de Armazenagem (recebido), perito (periciado), Fiel de Armazenagem (aceitação), Fiel de Suprimento, Fiel de Material, Gestor de Bens, Agente Financeiro e Agente Fiscal da UGE, e o Ordenador no topo.' },
    { id: 'cert_servico', so: (c) => c.tipo === 'servico', titulo: 'Certificado de Prestação de Serviço', como: 'Clique em "Certificado de Prestação de Serviço" abaixo: sai preenchido com a descrição do serviço (confira e ajuste o texto). Assinam: Agente Fiscal da OMAP, Agente Financeiro e Agente Fiscal da UGE, e o Ordenador.' },
    { id: 'terd', titulo: 'TERD (Termo de Recebimento Definitivo)', como: 'Clique em "TERD" abaixo: sai com contrato, NE, nota, objeto e valor. Assinam o Fiscal Técnico e o Gestor do Contrato.' },
    { id: 'ne_impressa', titulo: 'Imprimir a Nota de Empenho', como: 'No SIAFI, imprima a NE completa (2 páginas) de cada empenho usado no rateio.' },
    { id: 'simples', titulo: 'Consulta optante pelo Simples Nacional', como: 'Consulte o CNPJ da matriz do fornecedor no Simples Nacional e imprima.' },
    { id: 'taquari', so: (c) => c.taquari, titulo: 'Documentos da Taquari', como: 'O empenho é de recurso da Taquari: entram a Justificativa Administrativa – Execução de Empenhos e o Termo de Justificativa para Aquisição de Material, assinados pelo Ordenador.' },
    { id: 'para_cp', titulo: 'Colocar a nota numa CP', como: 'Em CP, abra a CP que vai ser enviada (ou crie uma nova) e inclua esta nota.' },
  ],
  cp: [
    { id: 'notas', titulo: 'Juntar as notas da CP', como: 'Inclua as notas que vão neste envio. Todas devem estar com "rateio ok" (a divisão entre NEs fechando com o valor da nota).' },
    { id: 'justificativa', titulo: 'Gerar as Justificativas', como: 'Clique em "Gerar Justificativas (uma por empresa)". Use quando a nota vai com menos de 10 dias do vencimento por atraso na entrega. Assina o Ordenador.' },
    { id: 'conferir', titulo: 'Conferir os documentos de cada nota', como: 'Para cada nota: DANFE com certificado no verso, TERD, NE impressa, autorização de uso da NF-e, Simples Nacional (e os da Taquari, quando for o caso). Na página de cada nota há a lista para marcar.' },
    { id: 'montar', titulo: 'Montar a Comunicação Padronizada', como: 'De: Auxiliar da Divisão de Material. Ao: Encarregado da Divisão de Finanças do CeIMRG. Assunto: envio de notas fiscais para liquidação e pagamento. Anexos com quantidades: A) notas fiscais, B) notas de empenho, C) Simples Nacional, D) autorizações de uso, E) justificativas, F) TERD. Tabela: firma, CNPJ, NF, NE e valor. Anote aqui o número da CP e o NUP.' },
    { id: 'assinar', titulo: 'Assinar e enviar ao CeIMRG', como: 'Assinatura digital do Auxiliar da Divisão de Material e envio. Mude a situação da CP para "Enviada ao CeIMRG".' },
    { id: 'pago', titulo: 'Acompanhar o pagamento', como: 'Quando o CeIMRG pagar, mude a situação da CP para "Paga".' },
  ],
};

export function passosDoProcesso(processo, contexto = {}) {
  return PASSOS[processo].filter((s) => !s.so || s.so(contexto));
}

export function progresso(lista, feitos = {}) {
  const ok = (s) => feitos?.[s.id]?.feito;
  return { feitos: lista.filter(ok).length, total: lista.length, proximo: lista.find((s) => !ok(s)) || null };
}
