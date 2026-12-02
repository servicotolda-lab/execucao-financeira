# Sistema de Execução Financeira — EsqdHU-51

Site com login para controlar créditos (com origem do dinheiro), empenhos, OVs com PTAX, notas fiscais com rateio entre empenhos e CPs.

- `site/` — páginas HTML/CSS/JS (sem etapa de compilação). Publicado pelo Cloudflare Pages com pasta de saída `site`.
- `sql/migrations/` — banco Supabase (projeto `execucao-financeira`, região São Paulo). Aplicar na ordem.
- `sql/tests/` — testes do banco; cada arquivo roda inteiro e termina em ROLLBACK (nada fica gravado).
- `supabase/functions/gerir-usuario/` — criação e desativação de contas (só administrador).
- `tests/` — testes do site: `npm test`.
- `docs/superpowers/` — desenho e plano.

## Regras principais
- Nada abre sem login; usuário desativado não lê nem grava nada.
- Saldo real = valor do empenho (inicial + reforços − anulações) − pago (rateios das notas).
- Saldo futuro = saldo real − reservado (itens de OV ainda não entregues com aquele empenho).
- O empenho reservado na OV é só previsão; o rateio da nota define de onde sai o dinheiro.
- PTAX obrigatório em OV de dólar ou euro; os valores em reais da OV usam sempre esse PTAX.
- CP só pode ser marcada como enviada ou paga se o rateio de todas as notas fechar.
- Toda alteração fica registrada na tabela `auditoria`.

## Cópia de segurança
Plano gratuito não tem cópia para baixar: em Cadastros, botão "Baixar cópia de tudo", toda semana.
