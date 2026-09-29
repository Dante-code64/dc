-- Snapshot extraído de produção em 30/08/2026. Não é uma migração — não altera o banco.
-- Funções auxiliares usadas por quase todas as outras RPCs abaixo.

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists(select 1 from public.app_admins where id = auth.uid());
$function$;

CREATE OR REPLACE FUNCTION public.is_restricted()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((
    select banned or (suspended_until is not null and suspended_until > now())
    from public.profiles where id = auth.uid()
  ), false);
$function$;

-- Adicionada em 29/09/2026: ponte @usuario -> e-mail pra permitir login por
-- @usuario (além de e-mail). profiles.username é público; auth.users.email
-- não é. Só essa função enxerga os dois lados. Chamada pelo cliente ANTES do
-- login (por isso EXECUTE pra anon), então o e-mail devolvido fica visível
-- no navegador -- é o trade-off inerente de permitir login por @usuario.
CREATE OR REPLACE FUNCTION public.get_email_by_username(p_username text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.username = lower(trim(p_username))
  limit 1;
$function$;

REVOKE ALL ON FUNCTION public.get_email_by_username(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_email_by_username(text) TO anon, authenticated;
