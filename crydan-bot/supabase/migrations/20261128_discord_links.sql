-- MIGRATION ADITIVA — vinculação Discord ↔ Crydan. NÃO APLICADA ATÉ APROVAÇÃO.
-- Só cria objetos novos; não altera nem apaga nada existente.
-- Reversão:
--   drop function public.unlink_discord(), public.confirm_discord_link(text),
--     public.bot_create_link_code(text), public.bot_resolve_user(text);
--   drop table public.discord_link_attempts, public.discord_link_codes, public.discord_links;
--
-- Fluxo:
--   1. Discord: /vincular -> bot_create_link_code(interaction.user.id) -> código (10 min, uso único).
--   2. Site (logado): confirm_discord_link(código) cria o vínculo.
--   3. Contas que já entram com Discord OAuth resolvem direto por auth.identities.
-- O ID do Discord nunca vem do site: vem do código gerado pelo bot.
-- Diferença para o rascunho: confirm_discord_link agora limita tentativas erradas
-- (5 por 15 min por usuário) e devolve {ok:false,error:...} em vez de lançar exceção
-- nos erros de código, porque exceção desfaz o registro da tentativa.

create table if not exists public.discord_links (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  discord_id text not null unique check (discord_id ~ '^[0-9]{15,25}$'),
  linked_at  timestamptz not null default now(),
  via        text not null default 'code' check (via in ('code', 'oauth'))
);
alter table public.discord_links enable row level security;
create policy discord_links_select_own on public.discord_links
  for select using (user_id = (select auth.uid()));
revoke insert, update, delete on public.discord_links from anon, authenticated;

create table if not exists public.discord_link_codes (
  code       text primary key,
  discord_id text not null check (discord_id ~ '^[0-9]{15,25}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes',
  used_at    timestamptz
);
alter table public.discord_link_codes enable row level security;
revoke all on public.discord_link_codes from anon, authenticated;

create table if not exists public.discord_link_attempts (
  id      bigint generated always as identity primary key,
  user_id uuid not null,
  at      timestamptz not null default now()
);
create index if not exists discord_link_attempts_user_at on public.discord_link_attempts (user_id, at desc);
alter table public.discord_link_attempts enable row level security;
revoke all on public.discord_link_attempts from anon, authenticated;

-- ── Funções do bot (somente service_role) ───────────────────────────────

create or replace function public.bot_resolve_user(p_discord_id text)
returns uuid language sql stable security definer set search_path = public, auth as $$
  select coalesce(
    (select user_id from public.discord_links where discord_id = p_discord_id),
    (select user_id from auth.identities where provider = 'discord' and provider_id = p_discord_id limit 1)
  );
$$;
revoke execute on function public.bot_resolve_user(text) from public, anon, authenticated;
grant  execute on function public.bot_resolve_user(text) to service_role;

create or replace function public.bot_create_link_code(p_discord_id text)
returns text language plpgsql security definer set search_path = public as $$
declare v_code text; v_pending int;
begin
  if p_discord_id is null or p_discord_id !~ '^[0-9]{15,25}$' then
    raise exception 'ID do Discord inválido';
  end if;
  if public.bot_resolve_user(p_discord_id) is not null then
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
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_row record; v_recent int;
begin
  if v_me is null then raise exception 'Não autenticado'; end if;
  if public.is_restricted() then raise exception 'Conta restrita'; end if;
  if exists (select 1 from public.discord_links where user_id = v_me) then
    return jsonb_build_object('ok', false, 'error', 'already_linked');
  end if;

  -- trava por usuário: impede rajadas paralelas de tentativas
  perform pg_advisory_xact_lock(hashtextextended('discord_link:' || v_me::text, 0));
  select count(*) into v_recent from public.discord_link_attempts
    where user_id = v_me and at > now() - interval '15 minutes';
  if v_recent >= 5 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;

  select * into v_row from public.discord_link_codes
    where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found or v_row.used_at is not null or v_row.expires_at < now() then
    insert into public.discord_link_attempts (user_id) values (v_me);
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  -- o Discord já pode ter sido vinculado a outra conta nesse meio tempo
  if public.bot_resolve_user(v_row.discord_id) is not null then
    return jsonb_build_object('ok', false, 'error', 'discord_taken');
  end if;

  insert into public.discord_links (user_id, discord_id, via) values (v_me, v_row.discord_id, 'code');
  update public.discord_link_codes set used_at = now() where code = v_row.code;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.confirm_discord_link(text) from public, anon;
grant  execute on function public.confirm_discord_link(text) to authenticated;

create or replace function public.unlink_discord()
returns void language sql security definer set search_path = public as $$
  delete from public.discord_links where user_id = auth.uid();
$$;
revoke execute on function public.unlink_discord() from public, anon;
grant  execute on function public.unlink_discord() to authenticated;

-- PENDENTE (site): campo "Código do Discord" em Configurações chamando confirm_discord_link
-- e tratando {ok:false,error}. Isso altera src/main.js e precisa de teste no navegador.
