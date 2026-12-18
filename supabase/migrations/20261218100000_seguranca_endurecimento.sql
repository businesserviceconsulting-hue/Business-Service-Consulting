/*
  =====================================================================
  BSC — Endurecimento de segurança (18 dez. 2026)
  =====================================================================
  Aplicada no projecto Supabase da BSC em 18 dez. 2026
  (migração "seguranca_endurecimento").

  1. Remove políticas antigas e permissivas (da migração 20251103),
     caso alguma tenha ficado na base de dados. Essas políticas
     deixavam QUALQUER utilizador autenticado ler, editar e apagar
     todos os pedidos, porque as políticas RLS somam-se (OR).
  2. Anti-spam do formulário público mais forte: telefone normalizado
     (só dígitos) e limite global de pedidos anónimos.
  3. Promotores não podem reescrever a origem, a data, o banco nem a
     simulação de um pedido.
  4. Impede que a equipa fique sem nenhum administrador activo.
  5. Tira ao público (anon) as permissões de tabela que não usa em
     profiles e admin_notes (hoje o RLS já bloqueia; isto é uma
     segunda barreira).
  =====================================================================
*/

-- ---------------------------------------------------------------------
-- 1. Políticas antigas (permissivas) — remover se existirem
-- ---------------------------------------------------------------------

drop policy if exists "Anyone can insert leads"                 on public.leads;
drop policy if exists "Authenticated users can view all leads"  on public.leads;
drop policy if exists "Authenticated users can update leads"    on public.leads;
drop policy if exists "Authenticated users can delete leads"    on public.leads;
drop policy if exists "Authenticated users can create notes"    on public.admin_notes;
drop policy if exists "Authenticated users can view all notes"  on public.admin_notes;

do $$
begin
  if to_regclass('public.service_analytics') is not null then
    execute 'drop policy if exists "Authenticated users can view analytics" on public.service_analytics';
    execute 'drop policy if exists "Authenticated users can insert analytics" on public.service_analytics';
    execute 'alter table public.service_analytics enable row level security';
    execute 'revoke all on public.service_analytics from anon, authenticated';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. Anti-spam do formulário público
--    • 3 pedidos por telefone (só dígitos) em 10 minutos
--    • 40 pedidos anónimos no total em 10 minutos (trava ataques que
--      mudam o número a cada pedido)
-- ---------------------------------------------------------------------

create index if not exists idx_leads_phone_digits_time
  on public.leads ((regexp_replace(phone, '\D', '', 'g')), created_at desc);

create or replace function public.leads_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_phone int;
  recent_all   int;
  digits       text;
begin
  if auth.uid() is null then
    digits := regexp_replace(new.phone, '\D', '', 'g');

    if char_length(digits) < 6 then
      raise exception 'Número de telefone inválido.' using errcode = 'P0001';
    end if;

    select count(*) into recent_phone
    from public.leads
    where regexp_replace(phone, '\D', '', 'g') = digits
      and created_at > now() - interval '10 minutes';

    select count(*) into recent_all
    from public.leads
    where promoter_id is null
      and source in ('landing_bsc', 'simulador')
      and created_at > now() - interval '10 minutes';

    if recent_phone >= 3 or recent_all >= 40 then
      raise exception 'Demasiados pedidos. Tente novamente mais tarde.'
        using errcode = 'P0001';
    end if;

    -- Pedidos públicos entram sempre com os valores por defeito
    new.status      := 'new';
    new.priority    := 'medium';
    new.promoter_id := null;
    new.created_at  := now();
    if new.source not in ('landing_bsc', 'simulador') then
      new.source := 'landing_bsc';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.leads_rate_limit() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Campos que um promotor não pode alterar
-- ---------------------------------------------------------------------

create or replace function public.protect_lead_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null
     and not public.has_role(array['admin', 'editor']::public.user_role[]) then
    if new.created_at is distinct from old.created_at
       or new.source     is distinct from old.source
       or new.bank       is distinct from old.bank
       or new.simulation is distinct from old.simulation then
      raise exception 'Sem permissão para alterar a origem, a data ou a simulação do pedido.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.protect_lead_fields() from public, anon, authenticated;

drop trigger if exists leads_protect_fields on public.leads;
create trigger leads_protect_fields
  before update on public.leads
  for each row execute function public.protect_lead_fields();

-- ---------------------------------------------------------------------
-- 4. Nunca ficar sem administrador activo
-- ---------------------------------------------------------------------

create or replace function public.keep_one_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin' and old.active
     and (new.role is distinct from 'admin' or not new.active) then
    if not exists (
      select 1 from public.profiles p
      where p.id <> old.id and p.role = 'admin' and p.active
    ) then
      raise exception 'Tem de existir pelo menos um administrador activo.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.keep_one_admin() from public, anon, authenticated;

drop trigger if exists profiles_keep_one_admin on public.profiles;
create trigger profiles_keep_one_admin
  before update on public.profiles
  for each row execute function public.keep_one_admin();

-- ---------------------------------------------------------------------
-- 5. Público sem permissões em tabelas internas
-- ---------------------------------------------------------------------

revoke all on public.profiles    from anon;
revoke all on public.admin_notes from anon;

/*
  Verificação depois de aplicar (SQL Editor):

    select tablename, policyname, roles, cmd
      from pg_policies where schemaname = 'public'
     order by tablename, policyname;

  Só devem aparecer as políticas das migrações v2 e v3
  (nomes em português, por exemplo "leads: público envia pedido").
*/
