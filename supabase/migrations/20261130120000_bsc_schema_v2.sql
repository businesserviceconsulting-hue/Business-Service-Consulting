/*
  =====================================================================
  BSC — Esquema da base de dados (v2)
  =====================================================================
  Reconstruído a partir do código da aplicação (landing page + painel).
  Substitui a migração 20251103101731, que estava desactualizada.

  Tabelas
    profiles     — perfil e role de cada utilizador do painel
    leads        — pedidos vindos do site e trabalhados no painel
    admin_notes  — notas internas sobre cada lead
    cases        — casos de sucesso (painel → site)
    studies      — estudos/artigos (painel → site)

  Roles (iguais ao AuthContext.tsx)
    admin     — tudo, incluindo gerir utilizadores
    editor    — conteúdo (casos e estudos) + ver leads
    promoter  — só os leads que lhe estão atribuídos

  Regras de segurança
    • Novos utilizadores entram como 'promoter' e INACTIVOS.
      O role nunca vem do cliente; só um admin activa e promove.
    • O público (anon) só pode INSERIR leads, e só nas colunas do
      formulário. Não pode ler nada da tabela.
    • Limite anti-spam: 3 pedidos por telefone em 10 minutos.
    • Todo o acesso do painel exige perfil activo (verificado no RLS,
      não apenas no browser).
  =====================================================================
*/

-- ---------------------------------------------------------------------
-- 0. Extensões e tipos
-- ---------------------------------------------------------------------

create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('admin', 'editor', 'promoter');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_status as enum ('new', 'contacted', 'converted', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 1. Função genérica de updated_at
-- ---------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. PROFILES
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  role        public.user_role not null default 'promoter',
  phone       text,
  active      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria o perfil automaticamente quando alguém se regista.
-- Ignora qualquer 'role' enviado no signUp: entra sempre como promoter inactivo.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(left(new.raw_user_meta_data ->> 'full_name', 120), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 3. Funções auxiliares de autorização (usadas nas políticas RLS)
--    security definer para não entrarem em recursão com o RLS de profiles.
-- ---------------------------------------------------------------------

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid() and p.active
$$;

create or replace function public.has_role(roles public.user_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = any (roles), false)
$$;

revoke all on function public.current_user_role() from public, anon;
revoke all on function public.has_role(public.user_role[]) from public, anon;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.has_role(public.user_role[]) to authenticated;

-- Impede que um utilizador altere o próprio role/active/email.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Só aplica a pedidos vindos da API (não ao SQL do painel do Supabase)
  if auth.uid() is not null and not public.has_role(array['admin']::public.user_role[]) then
    if new.role is distinct from old.role
       or new.active is distinct from old.active
       or new.email is distinct from old.email then
      raise exception 'Sem permissão para alterar role, estado ou email.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

alter table public.profiles enable row level security;

create policy "profiles: ver o próprio"
  on public.profiles for select to authenticated
  using (id = auth.uid());

create policy "profiles: admin vê todos"
  on public.profiles for select to authenticated
  using (public.has_role(array['admin']::public.user_role[]));

create policy "profiles: editar o próprio"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles: admin edita todos"
  on public.profiles for update to authenticated
  using (public.has_role(array['admin']::public.user_role[]))
  with check (public.has_role(array['admin']::public.user_role[]));

-- Inserção só pelo trigger; remoção apagando o utilizador em auth.users.

-- ---------------------------------------------------------------------
-- 4. LEADS
-- ---------------------------------------------------------------------

create table if not exists public.leads (
  id           uuid primary key default gen_random_uuid(),

  -- Dados do formulário público
  full_name    text not null check (char_length(btrim(full_name)) between 2 and 120),
  phone        text not null check (char_length(btrim(phone)) between 6 and 30),
  email        text check (email is null or (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  need         text check (need is null or char_length(need) <= 160),      -- serviço pretendido
  message      text check (message is null or char_length(message) <= 2000),
  source       text not null default 'landing_bsc' check (char_length(source) <= 60),

  -- Qualificação (preenchida no painel)
  net_salary   numeric(14, 2) check (net_salary is null or net_salary >= 0),
  profession   text,
  employer     text,
  profile_tag  text,
  priority     public.lead_priority not null default 'medium',
  status       public.lead_status   not null default 'new',
  notes        text,
  promoter_id  uuid references public.profiles (id) on delete set null,

  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_leads_created_at  on public.leads (created_at desc);
create index if not exists idx_leads_status      on public.leads (status);
create index if not exists idx_leads_promoter_id on public.leads (promoter_id);
create index if not exists idx_leads_phone_time  on public.leads (phone, created_at desc);

create trigger leads_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

-- Anti-spam: no máximo 3 pedidos do mesmo telefone em 10 minutos.
create or replace function public.leads_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent int;
begin
  if auth.uid() is null then
    select count(*) into recent
    from public.leads
    where phone = new.phone
      and created_at > now() - interval '10 minutes';

    if recent >= 3 then
      raise exception 'Demasiados pedidos. Tente novamente mais tarde.'
        using errcode = 'P0001';
    end if;

    -- Pedidos públicos entram sempre com os valores por defeito
    new.status      := 'new';
    new.priority    := 'medium';
    new.promoter_id := null;
    new.created_at  := now();
  end if;
  return new;
end;
$$;

create trigger leads_rate_limit
  before insert on public.leads
  for each row execute function public.leads_rate_limit();

alter table public.leads enable row level security;

-- O público só pode inserir nas colunas do formulário.
revoke insert, update, delete, select on public.leads from anon;
grant insert (full_name, phone, email, need, message, source) on public.leads to anon;

create policy "leads: público envia pedido"
  on public.leads for insert to anon
  with check (true);  -- colunas e valores controlados pelo GRANT e pelo trigger

create policy "leads: staff cria lead"
  on public.leads for insert to authenticated
  with check (
    public.has_role(array['admin', 'editor']::public.user_role[])
    or (public.has_role(array['promoter']::public.user_role[]) and promoter_id = auth.uid())
  );

create policy "leads: admin e editor vêem todos"
  on public.leads for select to authenticated
  using (public.has_role(array['admin', 'editor']::public.user_role[]));

create policy "leads: promotor vê os seus"
  on public.leads for select to authenticated
  using (public.has_role(array['promoter']::public.user_role[]) and promoter_id = auth.uid());

create policy "leads: admin edita todos"
  on public.leads for update to authenticated
  using (public.has_role(array['admin']::public.user_role[]))
  with check (public.has_role(array['admin']::public.user_role[]));

create policy "leads: promotor edita os seus"
  on public.leads for update to authenticated
  using (public.has_role(array['promoter']::public.user_role[]) and promoter_id = auth.uid())
  with check (promoter_id = auth.uid());   -- não pode passar o lead a outro

create policy "leads: só admin apaga"
  on public.leads for delete to authenticated
  using (public.has_role(array['admin']::public.user_role[]));

-- ---------------------------------------------------------------------
-- 5. ADMIN_NOTES
-- ---------------------------------------------------------------------

create table if not exists public.admin_notes (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references public.leads (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  note        text not null check (char_length(btrim(note)) between 1 and 4000),
  created_at  timestamptz not null default now()
);

create index if not exists idx_admin_notes_lead_id on public.admin_notes (lead_id, created_at desc);

alter table public.admin_notes enable row level security;

-- Quem consegue ver o lead (pelas políticas de leads) vê e escreve notas nele.
create policy "notes: ver notas de leads visíveis"
  on public.admin_notes for select to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id));

create policy "notes: criar em leads visíveis"
  on public.admin_notes for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.current_user_role() is not null
    and exists (select 1 from public.leads l where l.id = lead_id)
  );

create policy "notes: apagar as próprias ou admin"
  on public.admin_notes for delete to authenticated
  using (user_id = auth.uid() or public.has_role(array['admin']::public.user_role[]));

-- ---------------------------------------------------------------------
-- 6. CASES e STUDIES (conteúdo publicado no site)
-- ---------------------------------------------------------------------

create table if not exists public.cases (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 2 and 200),
  description  text not null check (char_length(description) <= 5000),
  published    boolean not null default true,
  created_by   uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.studies (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 2 and 200),
  content      text not null check (char_length(content) <= 50000),
  published    boolean not null default true,
  created_by   uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_cases_created_at   on public.cases (created_at desc);
create index if not exists idx_studies_created_at on public.studies (created_at desc);

create trigger cases_updated_at
  before update on public.cases
  for each row execute function public.set_updated_at();

create trigger studies_updated_at
  before update on public.studies
  for each row execute function public.set_updated_at();

alter table public.cases   enable row level security;
alter table public.studies enable row level security;

-- Leitura pública só do que está publicado (para o site poder mostrar).
create policy "cases: público lê publicados"
  on public.cases for select to anon, authenticated
  using (published);

create policy "cases: staff lê todos"
  on public.cases for select to authenticated
  using (public.current_user_role() is not null);

create policy "cases: admin e editor gerem"
  on public.cases for all to authenticated
  using (public.has_role(array['admin', 'editor']::public.user_role[]))
  with check (public.has_role(array['admin', 'editor']::public.user_role[]));

create policy "studies: público lê publicados"
  on public.studies for select to anon, authenticated
  using (published);

create policy "studies: staff lê todos"
  on public.studies for select to authenticated
  using (public.current_user_role() is not null);

create policy "studies: admin e editor gerem"
  on public.studies for all to authenticated
  using (public.has_role(array['admin', 'editor']::public.user_role[]))
  with check (public.has_role(array['admin', 'editor']::public.user_role[]));

-- O público só lê; não escreve conteúdo.
revoke insert, update, delete on public.cases, public.studies from anon;

-- As funções de trigger não devem ser chamáveis pela API (/rest/v1/rpc).
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.leads_rate_limit() from public, anon, authenticated;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

/*
  =====================================================================
  PRIMEIRO ADMIN (executar uma vez, no SQL Editor do Supabase)
  ---------------------------------------------------------------------
  1. Crie o utilizador em Authentication → Users → Add user.
  2. Execute:

     update public.profiles
        set role = 'admin', active = true, full_name = 'Nome do Admin'
      where email = 'email@do-admin.co.mz';

  A partir daí, os outros utilizadores são activados por um admin.
  =====================================================================
*/
