// Cria, desativa, reativa e redefine senha de usuários. Só administrador ativo pode chamar.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const servico = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: quem, error: erroQuem } = await servico.auth.getUser(token);
  if (erroQuem || !quem?.user) return resposta({ erro: 'Entre novamente.' }, 401);
  const { data: perfil } = await servico.from('perfis').select('papel, ativo').eq('id', quem.user.id).maybeSingle();
  if (!perfil?.ativo || perfil.papel !== 'admin') return resposta({ erro: 'Somente o administrador pode gerenciar usuários.' }, 403);

  let corpo: Record<string, string>;
  try { corpo = await req.json(); } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
  const { acao, id, email, nome, senha, papel } = corpo;

  if (acao === 'criar') {
    if (!email || !nome || !senha || senha.length < 8) return resposta({ erro: 'Informe nome, e-mail e senha com pelo menos 8 caracteres.' }, 400);
    const papelFinal = papel === 'admin' ? 'admin' : 'editor';
    const { data, error } = await servico.auth.admin.createUser({ email, password: senha, email_confirm: true });
    if (error) return resposta({ erro: /already/i.test(error.message) ? 'Já existe usuário com esse e-mail.' : error.message }, 400);
    const { error: e2 } = await servico.from('perfis').insert({ id: data.user.id, nome, email, papel: papelFinal, ativo: true });
    if (e2) { await servico.auth.admin.deleteUser(data.user.id); return resposta({ erro: e2.message }, 400); }
    return resposta({ ok: true, id: data.user.id });
  }
  if (!id) return resposta({ erro: 'Usuário não informado.' }, 400);
  if (id === quem.user.id && (acao === 'desativar' || (acao === 'mudar_papel' && papel !== 'admin')))
    return resposta({ erro: 'Você não pode tirar o próprio acesso de administrador.' }, 400);

  if (acao === 'desativar' || acao === 'reativar') {
    const ativo = acao === 'reativar';
    const { error } = await servico.from('perfis').update({ ativo }).eq('id', id);
    if (error) return resposta({ erro: error.message }, 400);
    await servico.auth.admin.updateUserById(id, { ban_duration: ativo ? 'none' : '876000h' });
    return resposta({ ok: true });
  }
  if (acao === 'mudar_papel') {
    const { error } = await servico.from('perfis').update({ papel: papel === 'admin' ? 'admin' : 'editor' }).eq('id', id);
    return error ? resposta({ erro: error.message }, 400) : resposta({ ok: true });
  }
  if (acao === 'redefinir_senha') {
    if (!senha || senha.length < 8) return resposta({ erro: 'A senha precisa ter pelo menos 8 caracteres.' }, 400);
    const { error } = await servico.auth.admin.updateUserById(id, { password: senha });
    return error ? resposta({ erro: error.message }, 400) : resposta({ ok: true });
  }
  return resposta({ erro: 'Ação desconhecida.' }, 400);
});
