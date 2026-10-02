-- RASCUNHO — NÃO APLICADO EM PRODUÇÃO. Revisar antes de rodar.
--
-- Motivo: verificado em produção (01/10/2026) que estas funções SECURITY DEFINER
-- estão com EXECUTE liberado para anon/authenticated (grant padrão PUBLIC), embora
-- sejam internas:
--   create_notification  -> qualquer pessoa (inclusive sem login) pode inserir
--                           notificação com título/texto/link/ator arbitrários para
--                           qualquer usuário (phishing, spam, falsificação de remetente;
--                           também dispara push via send-push).
--   log_security_event   -> anon pode poluir security_audit_logs.
--   guild_ensure_active_mission -> anon/authenticated podem criar missões para qualquer guilda.
--
-- Segurança da mudança: todas as funções que chamam essas três são SECURITY DEFINER
-- (conferido em pg_proc: triggers trg_*, send_pix, pvp_respond_challenge, admin_*,
-- guild_*), então continuam funcionando — a checagem de EXECUTE usa o dono da função.
-- Nenhuma das três é chamada via supabase.rpc() no frontend (conferido no código).
--
-- Reversão: grant execute on function ... to authenticated;

revoke execute on function public.create_notification(uuid, uuid, text, text, text, text, jsonb)
  from public, anon, authenticated;

revoke execute on function public.log_security_event(text, text, text, jsonb, boolean, text)
  from public, anon, authenticated;

-- Confirmar a assinatura exata antes de rodar:
--   select pg_get_function_identity_arguments('public.guild_ensure_active_mission'::regproc);
revoke execute on function public.guild_ensure_active_mission(uuid)
  from public, anon, authenticated;

-- Defesa em profundidade (já exigem auth.uid(), mas anon não precisa chamar):
revoke execute on function public.send_pix(uuid, integer, text) from public, anon;
revoke execute on function public.resolve_pve_battle(text) from public, anon;

-- admin_*: SECURITY.md afirma que anon foi bloqueado, mas admin_grant_crystals está
-- executável por anon. Proteção real é is_admin() dentro da função; ainda assim:
revoke execute on function public.admin_grant_crystals(uuid, integer, text) from public, anon;
-- (repetir para as demais admin_* após conferir a lista com has_function_privilege)

-- NÃO mexer em get_email_by_username: o login por @usuário precisa de anon.
