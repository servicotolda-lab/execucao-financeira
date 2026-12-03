import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_CHAVE } from './config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_CHAVE);

export function erroPT(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e || '');
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/duplicate key|unique/i.test(m)) return 'Já existe um registro com esse valor.';
  if (/violates check constraint/i.test(m)) return 'Algum campo está fora do formato permitido. Confira números, códigos e datas.';
  if (/violates foreign key/i.test(m)) return 'Este registro está ligado a outro e não pode ser apagado ou falta escolher um item ligado.';
  if (/violates not-null/i.test(m)) return 'Preencha os campos obrigatórios.';
  if (/JWT|permission denied|row-level security/i.test(m)) return 'Sem permissão. Entre novamente.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com o servidor. Tente de novo.';
  return m;
}

export async function exigirLogin() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { location.href = 'index.html'; throw new Error('sem sessão'); }
  const { data: perfil } = await sb.from('perfis').select('*').eq('id', session.user.id).maybeSingle();
  if (!perfil || !perfil.ativo) {
    await sb.auth.signOut();
    location.href = 'index.html?motivo=desativado';
    throw new Error('perfil inativo');
  }
  return perfil;
}

export async function listar(tabela, { select = '*', ordem, asc = true, filtros = {} } = {}) {
  let q = sb.from(tabela).select(select);
  for (const [campo, valor] of Object.entries(filtros)) q = valor === null ? q.is(campo, null) : q.eq(campo, valor);
  if (ordem) q = q.order(ordem, { ascending: asc });
  const { data, error } = await q;
  if (error) throw new Error(erroPT(error));
  return data;
}

export async function buscar(tabela, id, select = '*', chave = 'id') {
  const { data, error } = await sb.from(tabela).select(select).eq(chave, id).maybeSingle();
  if (error) throw new Error(erroPT(error));
  return data;
}

export async function salvar(tabela, registro, chave = 'id') {
  const dados = { ...registro };
  for (const c of ['criado_por', 'criado_em', 'alterado_por', 'alterado_em']) delete dados[c];
  const existe = dados[chave] !== undefined && dados[chave] !== null && dados[chave] !== '';
  const q = existe
    ? sb.from(tabela).update(dados).eq(chave, dados[chave]).select().single()
    : sb.from(tabela).insert(Object.fromEntries(Object.entries(dados).filter(([k]) => k !== chave || existe))).select().single();
  const { data, error } = await q;
  if (error) throw new Error(erroPT(error));
  return data;
}

export async function excluir(tabela, id, chave = 'id') {
  const { error } = await sb.from(tabela).delete().eq(chave, id);
  if (error) throw new Error(erroPT(error));
}

export async function chamar(funcao, args) {
  const { data, error } = await sb.rpc(funcao, args);
  if (error) throw new Error(erroPT(error));
  return data;
}

export async function sair() {
  await sb.auth.signOut();
  location.href = 'index.html';
}

// Busca todas as linhas, de 1000 em 1000 (o servidor devolve no máximo 1000 por vez).
export async function listarTudo(tabela, { select = '*', ordem, asc = true, filtros = {} } = {}) {
  const todas = [];
  for (let de = 0; ; de += 1000) {
    let q = sb.from(tabela).select(select);
    for (const [campo, valor] of Object.entries(filtros)) q = valor === null ? q.is(campo, null) : q.eq(campo, valor);
    if (ordem) q = q.order(ordem, { ascending: asc });
    const { data, error } = await q.range(de, de + 999);
    if (error) throw new Error(erroPT(error));
    todas.push(...data);
    if (data.length < 1000) return todas;
  }
}

// Grava vários registros de uma vez (em lotes de 500).
export async function inserirVarios(tabela, registros) {
  const saida = [];
  for (let i = 0; i < registros.length; i += 500) {
    const { data, error } = await sb.from(tabela).insert(registros.slice(i, i + 500)).select();
    if (error) throw new Error(erroPT(error));
    saida.push(...data);
  }
  return saida;
}
