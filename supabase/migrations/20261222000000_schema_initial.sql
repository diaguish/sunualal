-- Keur Clair — schéma initial de la base Supabase.
--
-- Une table par type de src/types/models.ts. Colonnes en snake_case : `fullName` → `full_name`, etc.
-- La conversion vers les types TypeScript se fera dans src/data/api.ts.
--
-- Conventions (les mêmes que l'app) :
--   - montants : entiers en FCFA ;
--   - dates : type `date` ; périodes de loyer : texte "YYYY-MM" ;
--   - identifiants : uuid générés par la base.
--
-- Sécurité : chaque ligne appartient à un propriétaire (`owner_id`, un compte Supabase Auth).
-- RLS est activé sur toutes les tables : un propriétaire connecté ne voit et ne modifie que ses lignes.
-- Un visiteur non connecté (clé publishable seule) ne voit rien.
--
-- Les clés étrangères incluent `owner_id` : un bail ne peut viser que le lot d'un même propriétaire,
-- même si quelqu'un devinait l'identifiant d'un lot qui n'est pas à lui.
--
-- À exécuter une fois dans Supabase : SQL Editor → coller ce fichier → Run.

-- ——— Biens, lots, locataires, baux ———

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  type text not null check (type in ('immeuble', 'maison_entiere', 'maison_chambres', 'local_commercial')),
  address text not null,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.units (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  property_id uuid not null,
  label text not null check (length(trim(label)) > 0),
  floor text,
  description text,
  rent integer not null check (rent >= 0),
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (property_id, owner_id) references public.properties (id, owner_id) on delete cascade
);

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  full_name text not null check (length(trim(full_name)) > 0),
  phone text not null,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.leases (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid not null,
  tenant_id uuid not null,
  rent integer not null check (rent >= 0),
  due_day smallint not null check (due_day between 1 and 28),
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  check (end_date > start_date),
  foreign key (unit_id, owner_id) references public.units (id, owner_id),
  foreign key (tenant_id, owner_id) references public.tenants (id, owner_id)
);

-- ——— Argent : paiements, quittances, dépenses ———

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lease_id uuid not null,
  period text not null check (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  amount integer not null check (amount > 0),
  method text not null check (method in ('wave', 'orange_money', 'especes', 'virement')),
  reference text,
  status text not null check (status in ('confirme', 'a_verifier')),
  paid_at date not null,
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (lease_id, owner_id) references public.leases (id, owner_id)
);

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  payment_id uuid not null unique,
  number text not null,
  issued_at date not null,
  created_at timestamptz not null default now(),
  -- Deux quittances d'un même propriétaire n'ont jamais le même numéro.
  unique (owner_id, number),
  foreign key (payment_id, owner_id) references public.payments (id, owner_id)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  property_id uuid not null,
  unit_id uuid,
  label text not null check (length(trim(label)) > 0),
  category text not null check (category in ('travaux', 'entretien', 'charges', 'taxes', 'autre')),
  amount integer not null check (amount > 0),
  date date not null,
  created_at timestamptz not null default now(),
  foreign key (property_id, owner_id) references public.properties (id, owner_id),
  foreign key (unit_id, owner_id) references public.units (id, owner_id)
);

-- ——— Travaux : interventions ———

create table public.interventions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  property_id uuid not null,
  unit_id uuid,
  label text not null check (length(trim(label)) > 0),
  -- Vide si l'intervention a été signalée par le propriétaire.
  reported_by_tenant_id uuid,
  reported_at date not null,
  estimated_cost integer check (estimated_cost >= 0),
  status text not null default 'en_cours' check (status in ('en_cours', 'termine')),
  created_at timestamptz not null default now(),
  foreign key (property_id, owner_id) references public.properties (id, owner_id),
  foreign key (unit_id, owner_id) references public.units (id, owner_id),
  foreign key (reported_by_tenant_id, owner_id) references public.tenants (id, owner_id)
);

-- ——— Index : les recherches par propriétaire et par clé étrangère ———

create index on public.properties (owner_id);
create index on public.units (owner_id, property_id);
create index on public.tenants (owner_id);
create index on public.leases (owner_id, unit_id);
create index on public.leases (owner_id, tenant_id);
create index on public.payments (owner_id, lease_id, period);
create index on public.receipts (owner_id);
create index on public.expenses (owner_id, property_id);
create index on public.expenses (owner_id, unit_id);
create index on public.interventions (owner_id, property_id);
create index on public.interventions (owner_id, unit_id);
create index on public.interventions (owner_id, reported_by_tenant_id);

-- ——— Sécurité : RLS et droits ———
--
-- Chaque table : RLS activé, une seule règle « le propriétaire connecté gère ses lignes ».
-- Droits donnés explicitement à `authenticated` (Supabase ne les donne plus forcément par défaut),
-- et retirés à `anon` : sans connexion, aucune donnée n'est lisible.

do $$
declare
  t text;
begin
  foreach t in array array[
    'properties', 'units', 'tenants', 'leases', 'payments', 'receipts', 'expenses', 'interventions'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated '
      'using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))',
      t || '_proprietaire', t
    );
    execute format('revoke all on table public.%I from anon', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
  end loop;
end
$$;
