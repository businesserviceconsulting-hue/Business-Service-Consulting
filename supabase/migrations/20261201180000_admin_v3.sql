/*
  =====================================================================
  BSC — Painel administrativo (v3)
  =====================================================================
  • simulator_rates : taxas e regras de cada banco, editáveis no painel.
                      Leitura pública (o site calcula com elas); escrita
                      apenas por administradores.
  • leads           : nova coluna "simulation" (simulação estruturada
                      enviada pelo simulador do site) e "bank".
  • cases           : etiqueta e imagem, para aparecerem no site.
  • studies         : resumo opcional.
  =====================================================================
*/

-- ---------------------------------------------------------------------
-- 1. TAXAS DO SIMULADOR
-- ---------------------------------------------------------------------

create table if not exists public.simulator_rates (
  bank        text primary key check (bank in ('atlantico', 'absa', 'fcb', 'fdh')),
  config      jsonb not null check (jsonb_typeof(config) = 'object' and pg_column_size(config) < 20000),
  active      boolean not null default true,
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid() references public.profiles (id) on delete set null
);

create trigger simulator_rates_updated_at
  before update on public.simulator_rates
  for each row execute function public.set_updated_at();

-- Regista quem alterou
create or replace function public.simulator_rates_stamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end;
$$;
revoke execute on function public.simulator_rates_stamp() from public, anon, authenticated;

create trigger simulator_rates_stamp
  before insert or update on public.simulator_rates
  for each row execute function public.simulator_rates_stamp();

alter table public.simulator_rates enable row level security;

create policy "rates: leitura pública"
  on public.simulator_rates for select to anon, authenticated
  using (true);

create policy "rates: admin gere"
  on public.simulator_rates for all to authenticated
  using (public.has_role(array['admin']::public.user_role[]))
  with check (public.has_role(array['admin']::public.user_role[]));

revoke insert, update, delete on public.simulator_rates from anon;

-- Valores iniciais = condições das folhas de cálculo dos bancos
insert into public.simulator_rates (bank, config) values
('atlantico', '{
  "actualizadoEm": "Folha ''Novas taxas''",
  "taxaPorPrazo": {"6":0.6525,"9":0.6525,"12":0.6525,"15":0.6525,"18":0.6525,"24":0.6525,"36":0.599,"48":0.599,"60":0.5257,"72":0.5257},
  "comissaoOrganizacao": 0.005, "comissaoMinima": 300, "taxaNotario": 300,
  "seguroMensal": 0.00085, "rendimentoResidualMinimo": 3000
}'::jsonb),
('absa', '{
  "actualizadoEm": "Folha ''Scheme Loan Agent Sales''",
  "taxaAnual": 0.265, "prazoMax": 72, "montanteMin": 3000, "idadeMax": 65,
  "comissaoPreparos": 0.025, "seguroVidaAnual": 0.0085, "dsrMax": null
}'::jsonb),
('fcb', '{
  "actualizadoEm": "New rates June 09 2025",
  "taxaPorPrazo": {"6":0.45,"9":0.45,"12":0.42,"24":0.41,"36":0.405,"48":0.385,"60":0.375,"72":0.36,"84":0.35},
  "seguroMensal": 0.00109, "taxaAdministrativa": 0.12, "seloSobreJurosETaxa": 0.02
}'::jsonb),
('fdh', '{
  "actualizadoEm": "Simulador Retalho Final V2",
  "taxaAnual": 0.32, "prazoMax": 60, "comissaoPreparo": 0.015, "comissaoDesembolso": 0.01, "esforcoMax": 0.5,
  "seguroPorPrazo": [{"ate":12,"taxa":0.02},{"ate":24,"taxa":0.035},{"ate":36,"taxa":0.0425},{"ate":48,"taxa":0.05},{"ate":60,"taxa":0.055}]
}'::jsonb)
on conflict (bank) do nothing;

-- ---------------------------------------------------------------------
-- 2. PEDIDOS: simulação estruturada
-- ---------------------------------------------------------------------

alter table public.leads
  add column if not exists bank text check (bank is null or bank in ('atlantico', 'absa', 'fcb', 'fdh')),
  add column if not exists simulation jsonb check (
    simulation is null or (jsonb_typeof(simulation) = 'object' and pg_column_size(simulation) < 4000)
  );

create index if not exists idx_leads_bank on public.leads (bank);

-- O público pode enviar também a simulação
grant insert (bank, simulation) on public.leads to anon;

-- ---------------------------------------------------------------------
-- 3. CONTEÚDO
-- ---------------------------------------------------------------------

alter table public.cases
  add column if not exists tag text check (tag is null or char_length(tag) <= 60),
  add column if not exists image_url text check (image_url is null or (char_length(image_url) <= 600 and image_url ~* '^https://'));

alter table public.studies
  add column if not exists excerpt text check (excerpt is null or char_length(excerpt) <= 400);

