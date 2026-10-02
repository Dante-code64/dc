-- RASCUNHO — NÃO APLICADO EM PRODUÇÃO. Só adiciona objetos novos; não altera nem apaga nada existente.
-- Reversão: drop function ...; drop table public.discord_link_codes, public.discord_links;
--
-- Fluxo:
--   1. No Discord, /vincular -> bot chama bot_create_link_code(discord_id) e mostra o código.
--   2. No site (logado), o usuário digita o código -> confirm_discord_link(code) cria o vínculo.
--   3. Contas que já entraram no site com Discord OAuth são resolvidas direto por auth.identities
--      (não precisam de código).
-- O ID do Discord nunca vem do site: vem do código gerado pelo bot a partir de interaction.user.id.

create table if not exists public.discord_links (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  discord_id text not null unique check (discord_id ~ '^[0-9]{15,25}$'),
  linked_at timestamptz not null default now(),
  via       text not null default 'code' check (via in ('code', 'oauth'))
);
alter table public.discord_links enable row level security;

create policy discord_links_select_own on public.discord_links
  for select using (user_id = (select auth.uid()));
-- Sem policies de INSERT/UPDATE/DELETE: só as funções abaixo (SECURITY DEFINER) escrevem.
revoke insert, update, delete on public.discord_links from anon, authenticated;

create table if not exists public.discord_link_codes (
  code       text primary key,
  discord_id text not null check (discord_id ~ '^[0-9]{15,25}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes',
  used_at    timestamptz
);
alter table public.discord_link_codes enable row level security;
-- Propositalmente SEM policies: ninguém via API pública lê os códigos; service_role ignora RLS.
revoke all on public.discord_link_codes from anon, authenticated;

-- ── Funções do bot (somente service_role) ───────────────────────────────

create or replace function public.bot_resolve_user(p_discord_id text)
returns uuid
language sql stable security definer
set search_path = public, auth
as $$
  select coalesce(
    (select user_id from public.discord_links where discord_id = p_discord_id),
    (select user_id from auth.identities where provider = 'discord' and provider_id = p_discord_id limit 1)
  );
$$;
revoke execute on function public.bot_resolve_user(text) from public, anon, authenticated;
grant  execute on function public.bot_resolve_user(text) to service_role;

create or replace function public.bot_create_link_code(p_discord_id text)
returns text
language plpgsql security definer
set search_path = public
as $$
declare v_code text; v_pending int;
begin
  if p_discord_id is null or p_discord_id !~ '^[0-9]{15,25}$' then
    raise exception 'ID do Discord inválido';
  end if;
  if exists (select 1 from public.discord_links where discord_id = p_discord_id) then
    raise exception 'Este Discord já está vinculado';
  end if;
  select count(*) into v_pending from public.discord_link_codes
    where discord_id = p_discord_id and used_at is null and expires_at > now();
  if v_pending >= 3 then
    raise exception 'Muitos códigos pendentes. Aguarde alguns minutos.';
  end if;
  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    exit when not exists (select 1 from public.discord_link_codes where code = v_code);
  end loop;
  insert into public.discord_link_codes (code, discord_id) values (v_code, p_discord_id);
  return v_code;
end;
$$;
revoke execute on function public.bot_create_link_code(text) from public, anon, authenticated;
grant  execute on function public.bot_create_link_code(text) to service_role;

-- ── Funções do site (usuário logado) ────────────────────────────────────

create or replace function public.confirm_discord_link(p_code text)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare v_me uuid := auth.uid(); v_row record;
begin
  if v_me is null then raise exception 'Não autenticado'; end if;
  if public.is_restricted() then raise exception 'Conta restrita'; end if;
  if exists (select 1 from public.discord_links where user_id = v_me) then
    raise exception 'Sua conta já tem um Discord vinculado';
  end if;

  select * into v_row from public.discord_link_codes
    where code = upper(trim(p_code)) for update;
  if not found or v_row.used_at is not null or v_row.expires_at < now() then
    raise exception 'Código inválido ou expirado';
  end if;

  insert into public.discord_links (user_id, discord_id, via) values (v_me, v_row.discord_id, 'code');
  update public.discord_link_codes set used_at = now() where code = v_row.code;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.confirm_discord_link(text) from public, anon;
grant  execute on function public.confirm_discord_link(text) to authenticated;

create or replace function public.unlink_discord()
returns void
language sql security definer
set search_path = public
as $$
  delete from public.discord_links where user_id = auth.uid();
$$;
revoke execute on function public.unlink_discord() from public, anon;
grant  execute on function public.unlink_discord() to authenticated;

-- PENDÊNCIAS conhecidas deste rascunho:
--  * Limitar tentativas erradas em confirm_discord_link (hoje um usuário logado pode tentar
--    adivinhar códigos; espaço de 40 bits + expiração de 10 min mitigam, mas falta rate limit).
--  * Site: campo "Código do Discord" em Configurações (muda o main.js — requer teste no navegador).
