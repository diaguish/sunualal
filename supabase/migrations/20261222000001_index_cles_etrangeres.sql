-- Keur Clair — correction des index des clés étrangères.
--
-- Les clés étrangères sont sur (x_id, owner_id), mais la migration initiale indexait
-- (owner_id, x_id) : dans cet ordre, Postgres ne peut pas s'en servir pour les liens
-- entre tables (alerte « Unindexed foreign keys » de Supabase).
-- On remplace ces index par (x_id, owner_id), et on garde un index sur owner_id seul
-- pour le filtre de sécurité (RLS) de chaque table.
--
-- Rejouable sans risque.

drop index if exists public.units_owner_id_property_id_idx;
drop index if exists public.leases_owner_id_unit_id_idx;
drop index if exists public.leases_owner_id_tenant_id_idx;
drop index if exists public.payments_owner_id_lease_id_period_idx;
drop index if exists public.expenses_owner_id_property_id_idx;
drop index if exists public.expenses_owner_id_unit_id_idx;
drop index if exists public.interventions_owner_id_property_id_idx;
drop index if exists public.interventions_owner_id_unit_id_idx;
drop index if exists public.interventions_owner_id_reported_by_tenant_id_idx;

-- Une clé étrangère = un index dans le même ordre de colonnes.
create index if not exists units_property_id_owner_id_idx on public.units (property_id, owner_id);
create index if not exists leases_unit_id_owner_id_idx on public.leases (unit_id, owner_id);
create index if not exists leases_tenant_id_owner_id_idx on public.leases (tenant_id, owner_id);
create index if not exists payments_lease_id_owner_id_period_idx on public.payments (lease_id, owner_id, period);
create index if not exists receipts_payment_id_owner_id_idx on public.receipts (payment_id, owner_id);
create index if not exists expenses_property_id_owner_id_idx on public.expenses (property_id, owner_id);
create index if not exists expenses_unit_id_owner_id_idx on public.expenses (unit_id, owner_id);
create index if not exists interventions_property_id_owner_id_idx on public.interventions (property_id, owner_id);
create index if not exists interventions_unit_id_owner_id_idx on public.interventions (unit_id, owner_id);
create index if not exists interventions_reported_by_tenant_id_owner_id_idx on public.interventions (reported_by_tenant_id, owner_id);

-- Filtre RLS « owner_id = utilisateur connecté » (properties, tenants et receipts en ont déjà un).
create index if not exists units_owner_id_idx on public.units (owner_id);
create index if not exists leases_owner_id_idx on public.leases (owner_id);
create index if not exists payments_owner_id_idx on public.payments (owner_id);
create index if not exists expenses_owner_id_idx on public.expenses (owner_id);
create index if not exists interventions_owner_id_idx on public.interventions (owner_id);
