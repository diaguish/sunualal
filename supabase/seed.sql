-- Keur Clair — jeu de départ : les données fictives de la maquette (générées depuis src/data/mock.ts).
--
-- Prérequis : avoir exécuté supabase/migrations/20261222000000_schema_initial.sql.
--
-- Les données appartiennent à un compte Supabase Auth. Avant d'exécuter :
--   1. Authentication → Users → « Add user » : créez le compte du propriétaire (e-mail + mot de passe) ;
--   2. remplacez l'e-mail ci-dessous (ou laissez-le vide s'il n'y a qu'un seul compte) ;
--   3. SQL Editor → coller ce fichier → Run.
--
-- Rejouable sans risque : si ce compte a déjà des biens, le script ne fait rien.
-- Attention : les dates sont celles de la maquette (octobre 2026). Avec la vraie date du jour,
-- les mois suivants apparaîtront comme impayés.

create or replace function pg_temp.k(owner uuid, key text) returns uuid
language sql immutable as $$ select md5(owner::text || ':' || key)::uuid $$;

do $$
declare
  v_email text := '';  -- ← e-mail du propriétaire, ou vide s'il n'y a qu'un compte
  v_owner uuid;
begin
  if v_email <> '' then
    select id into v_owner from auth.users where email = v_email;
  elsif (select count(*) from auth.users) = 1 then
    select id into v_owner from auth.users;
  end if;
  if v_owner is null then
    raise exception 'Compte introuvable : créez-le dans Authentication → Users, puis renseignez v_email.';
  end if;
  if exists (select 1 from public.properties where owner_id = v_owner) then
    raise notice 'Ce compte a déjà des données : rien n''est ajouté.';
    return;
  end if;

  -- Identifiants : un uuid stable par ligne et par compte, tiré de l'identifiant de mock.ts.
  insert into public.properties (id, owner_id, name, type, address) values
    (pg_temp.k(v_owner, 'p-teranga'), v_owner, 'Résidence Teranga', 'immeuble', 'Mermoz, Dakar'),
    (pg_temp.k(v_owner, 'p-baobab'), v_owner, 'Immeuble Baobab', 'immeuble', 'Sacré-Cœur, Dakar'),
    (pg_temp.k(v_owner, 'p-villa'), v_owner, 'Villa Sacré-Cœur 3', 'maison_entiere', 'Sacré-Cœur 3, Dakar');

  insert into public.units (id, owner_id, property_id, label, floor, description, rent) values
    (pg_temp.k(v_owner, 'u-a1'), v_owner, pg_temp.k(v_owner, 'p-teranga'), 'A1', 'Niv. A', 'F2', 150000),
    (pg_temp.k(v_owner, 'u-a2'), v_owner, pg_temp.k(v_owner, 'p-teranga'), 'A2', 'Niv. A', 'F2', 150000),
    (pg_temp.k(v_owner, 'u-b1'), v_owner, pg_temp.k(v_owner, 'p-teranga'), 'B1', 'Niv. B', 'F2', 250000),
    (pg_temp.k(v_owner, 'u-b2'), v_owner, pg_temp.k(v_owner, 'p-teranga'), 'B2', 'Niv. B', 'F2', 250000),
    (pg_temp.k(v_owner, 'u-c1'), v_owner, pg_temp.k(v_owner, 'p-teranga'), 'C1', 'Niv. C', 'F3', 150000),
    (pg_temp.k(v_owner, 'u-c2'), v_owner, pg_temp.k(v_owner, 'p-teranga'), 'C2', 'Niv. C', 'F3', 150000),
    (pg_temp.k(v_owner, 'u-rdc1'), v_owner, pg_temp.k(v_owner, 'p-baobab'), 'RDC 1', 'RDC', null, 120000),
    (pg_temp.k(v_owner, 'u-rdc2'), v_owner, pg_temp.k(v_owner, 'p-baobab'), 'RDC 2', 'RDC', null, 120000),
    (pg_temp.k(v_owner, 'u-1a'), v_owner, pg_temp.k(v_owner, 'p-baobab'), '1A', '1er étage', null, 150000),
    (pg_temp.k(v_owner, 'u-1b'), v_owner, pg_temp.k(v_owner, 'p-baobab'), '1B', '1er étage', null, 200000),
    (pg_temp.k(v_owner, 'u-2a'), v_owner, pg_temp.k(v_owner, 'p-baobab'), '2A', '2e étage', null, 150000),
    (pg_temp.k(v_owner, 'u-2b'), v_owner, pg_temp.k(v_owner, 'p-baobab'), '2B', '2e étage', null, 150000),
    (pg_temp.k(v_owner, 'u-3a'), v_owner, pg_temp.k(v_owner, 'p-baobab'), '3A', '3e étage', null, 150000),
    (pg_temp.k(v_owner, 'u-3b'), v_owner, pg_temp.k(v_owner, 'p-baobab'), '3B', '3e étage', null, 150000),
    (pg_temp.k(v_owner, 'u-villa'), v_owner, pg_temp.k(v_owner, 'p-villa'), 'Villa', null, null, 600000);

  insert into public.tenants (id, owner_id, full_name, phone) values
    (pg_temp.k(v_owner, 't-moussa'), v_owner, 'Moussa Diop', '+221 77 100 00 01'),
    (pg_temp.k(v_owner, 't-fatou'), v_owner, 'Fatou Sow', '+221 77 100 00 02'),
    (pg_temp.k(v_owner, 't-awa'), v_owner, 'Awa Ndiaye', '+221 77 100 00 03'),
    (pg_temp.k(v_owner, 't-ibrahima'), v_owner, 'Ibrahima Fall', '+221 77 100 00 04'),
    (pg_temp.k(v_owner, 't-khady'), v_owner, 'Khady Thiam', '+221 77 100 00 05'),
    (pg_temp.k(v_owner, 't-seynabou'), v_owner, 'Seynabou Mbaye', '+221 77 100 00 06'),
    (pg_temp.k(v_owner, 't-modou'), v_owner, 'Modou Kane', '+221 77 100 00 07'),
    (pg_temp.k(v_owner, 't-ousmane'), v_owner, 'Ousmane Gueye', '+221 77 100 00 08'),
    (pg_temp.k(v_owner, 't-mariama'), v_owner, 'Mariama Bâ', '+221 77 100 00 09'),
    (pg_temp.k(v_owner, 't-astou'), v_owner, 'Astou Lô', '+221 77 100 00 10'),
    (pg_temp.k(v_owner, 't-cheikh'), v_owner, 'Cheikh Sarr', '+221 77 100 00 11'),
    (pg_temp.k(v_owner, 't-pape'), v_owner, 'Pape Samba Ndoye', '+221 77 100 00 12'),
    (pg_temp.k(v_owner, 't-alioune'), v_owner, 'Alioune Cissé', '+221 77 100 00 13');

  insert into public.leases (id, owner_id, unit_id, tenant_id, rent, due_day, start_date, end_date) values
    (pg_temp.k(v_owner, 'l-a1'), v_owner, pg_temp.k(v_owner, 'u-a1'), pg_temp.k(v_owner, 't-moussa'), 150000, 5, '2025-02-01'::date, '2027-01-31'::date),
    (pg_temp.k(v_owner, 'l-a2'), v_owner, pg_temp.k(v_owner, 'u-a2'), pg_temp.k(v_owner, 't-fatou'), 150000, 5, '2025-06-01'::date, '2027-05-31'::date),
    (pg_temp.k(v_owner, 'l-b1'), v_owner, pg_temp.k(v_owner, 'u-b1'), pg_temp.k(v_owner, 't-awa'), 250000, 5, '2024-12-01'::date, '2026-11-30'::date),
    (pg_temp.k(v_owner, 'l-b2'), v_owner, pg_temp.k(v_owner, 'u-b2'), pg_temp.k(v_owner, 't-ibrahima'), 250000, 10, '2025-03-01'::date, '2027-02-28'::date),
    (pg_temp.k(v_owner, 'l-c1'), v_owner, pg_temp.k(v_owner, 'u-c1'), pg_temp.k(v_owner, 't-khady'), 150000, 5, '2025-09-01'::date, '2027-08-31'::date),
    (pg_temp.k(v_owner, 'l-rdc1'), v_owner, pg_temp.k(v_owner, 'u-rdc1'), pg_temp.k(v_owner, 't-seynabou'), 120000, 10, '2025-01-01'::date, '2026-12-31'::date),
    (pg_temp.k(v_owner, 'l-rdc2'), v_owner, pg_temp.k(v_owner, 'u-rdc2'), pg_temp.k(v_owner, 't-modou'), 120000, 15, '2025-04-01'::date, '2027-03-31'::date),
    (pg_temp.k(v_owner, 'l-1a'), v_owner, pg_temp.k(v_owner, 'u-1a'), pg_temp.k(v_owner, 't-ousmane'), 150000, 5, '2025-05-01'::date, '2027-04-30'::date),
    (pg_temp.k(v_owner, 'l-1b'), v_owner, pg_temp.k(v_owner, 'u-1b'), pg_temp.k(v_owner, 't-mariama'), 200000, 5, '2025-01-01'::date, '2026-12-31'::date),
    (pg_temp.k(v_owner, 'l-2a'), v_owner, pg_temp.k(v_owner, 'u-2a'), pg_temp.k(v_owner, 't-astou'), 150000, 25, '2025-07-01'::date, '2027-06-30'::date),
    (pg_temp.k(v_owner, 'l-2b'), v_owner, pg_temp.k(v_owner, 'u-2b'), pg_temp.k(v_owner, 't-cheikh'), 150000, 5, '2025-08-01'::date, '2027-07-31'::date),
    (pg_temp.k(v_owner, 'l-3a'), v_owner, pg_temp.k(v_owner, 'u-3a'), pg_temp.k(v_owner, 't-pape'), 150000, 5, '2025-10-01'::date, '2027-09-30'::date),
    (pg_temp.k(v_owner, 'l-villa'), v_owner, pg_temp.k(v_owner, 'u-villa'), pg_temp.k(v_owner, 't-alioune'), 600000, 5, '2024-10-01'::date, '2027-09-30'::date);

  insert into public.payments (id, owner_id, lease_id, period, amount, method, reference, status, paid_at) values
    (pg_temp.k(v_owner, 'pay-1'), v_owner, pg_temp.k(v_owner, 'l-a1'), '2026-10', 150000, 'wave', null, 'confirme', '2026-10-03'::date),
    (pg_temp.k(v_owner, 'pay-2'), v_owner, pg_temp.k(v_owner, 'l-a2'), '2026-10', 150000, 'orange_money', null, 'confirme', '2026-10-04'::date),
    (pg_temp.k(v_owner, 'pay-3'), v_owner, pg_temp.k(v_owner, 'l-b2'), '2026-10', 100000, 'especes', null, 'confirme', '2026-10-09'::date),
    (pg_temp.k(v_owner, 'pay-4'), v_owner, pg_temp.k(v_owner, 'l-c1'), '2026-10', 150000, 'wave', null, 'confirme', '2026-10-09'::date),
    (pg_temp.k(v_owner, 'pay-5'), v_owner, pg_temp.k(v_owner, 'l-rdc1'), '2026-10', 120000, 'wave', null, 'confirme', '2026-10-10'::date),
    (pg_temp.k(v_owner, 'pay-6'), v_owner, pg_temp.k(v_owner, 'l-1b'), '2026-10', 200000, 'wave', 'WV-8F3K2A', 'confirme', '2026-10-05'::date),
    (pg_temp.k(v_owner, 'pay-7'), v_owner, pg_temp.k(v_owner, 'l-2b'), '2026-10', 150000, 'orange_money', null, 'confirme', '2026-10-05'::date),
    (pg_temp.k(v_owner, 'pay-8'), v_owner, pg_temp.k(v_owner, 'l-3a'), '2026-10', 150000, 'wave', null, 'a_verifier', '2026-10-13'::date),
    (pg_temp.k(v_owner, 'pay-9'), v_owner, pg_temp.k(v_owner, 'l-villa'), '2026-10', 600000, 'virement', null, 'confirme', '2026-10-05'::date),
    (pg_temp.k(v_owner, 'pay-l-a1-2026-05'), v_owner, pg_temp.k(v_owner, 'l-a1'), '2026-05', 150000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a1-2026-06'), v_owner, pg_temp.k(v_owner, 'l-a1'), '2026-06', 150000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a1-2026-07'), v_owner, pg_temp.k(v_owner, 'l-a1'), '2026-07', 150000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a1-2026-08'), v_owner, pg_temp.k(v_owner, 'l-a1'), '2026-08', 150000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a1-2026-09'), v_owner, pg_temp.k(v_owner, 'l-a1'), '2026-09', 150000, 'wave', null, 'confirme', '2026-09-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a2-2026-05'), v_owner, pg_temp.k(v_owner, 'l-a2'), '2026-05', 150000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a2-2026-06'), v_owner, pg_temp.k(v_owner, 'l-a2'), '2026-06', 150000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a2-2026-07'), v_owner, pg_temp.k(v_owner, 'l-a2'), '2026-07', 150000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a2-2026-08'), v_owner, pg_temp.k(v_owner, 'l-a2'), '2026-08', 150000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-a2-2026-09'), v_owner, pg_temp.k(v_owner, 'l-a2'), '2026-09', 150000, 'wave', null, 'confirme', '2026-09-04'::date),
    (pg_temp.k(v_owner, 'pay-l-b1-2026-05'), v_owner, pg_temp.k(v_owner, 'l-b1'), '2026-05', 250000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-b1-2026-06'), v_owner, pg_temp.k(v_owner, 'l-b1'), '2026-06', 250000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-b1-2026-07'), v_owner, pg_temp.k(v_owner, 'l-b1'), '2026-07', 250000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-b1-2026-08'), v_owner, pg_temp.k(v_owner, 'l-b1'), '2026-08', 250000, 'wave', null, 'confirme', '2026-08-08'::date),
    (pg_temp.k(v_owner, 'pay-l-b2-2026-05'), v_owner, pg_temp.k(v_owner, 'l-b2'), '2026-05', 250000, 'wave', null, 'confirme', '2026-05-09'::date),
    (pg_temp.k(v_owner, 'pay-l-b2-2026-06'), v_owner, pg_temp.k(v_owner, 'l-b2'), '2026-06', 250000, 'wave', null, 'confirme', '2026-06-09'::date),
    (pg_temp.k(v_owner, 'pay-l-b2-2026-07'), v_owner, pg_temp.k(v_owner, 'l-b2'), '2026-07', 250000, 'wave', null, 'confirme', '2026-07-13'::date),
    (pg_temp.k(v_owner, 'pay-l-b2-2026-08'), v_owner, pg_temp.k(v_owner, 'l-b2'), '2026-08', 250000, 'wave', null, 'confirme', '2026-08-09'::date),
    (pg_temp.k(v_owner, 'pay-l-b2-2026-09'), v_owner, pg_temp.k(v_owner, 'l-b2'), '2026-09', 250000, 'wave', null, 'confirme', '2026-09-09'::date),
    (pg_temp.k(v_owner, 'pay-l-c1-2026-05'), v_owner, pg_temp.k(v_owner, 'l-c1'), '2026-05', 150000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-c1-2026-06'), v_owner, pg_temp.k(v_owner, 'l-c1'), '2026-06', 150000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-c1-2026-07'), v_owner, pg_temp.k(v_owner, 'l-c1'), '2026-07', 150000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-c1-2026-08'), v_owner, pg_temp.k(v_owner, 'l-c1'), '2026-08', 150000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-c1-2026-09'), v_owner, pg_temp.k(v_owner, 'l-c1'), '2026-09', 150000, 'wave', null, 'confirme', '2026-09-04'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc1-2026-05'), v_owner, pg_temp.k(v_owner, 'l-rdc1'), '2026-05', 120000, 'wave', null, 'confirme', '2026-05-09'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc1-2026-06'), v_owner, pg_temp.k(v_owner, 'l-rdc1'), '2026-06', 120000, 'wave', null, 'confirme', '2026-06-09'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc1-2026-07'), v_owner, pg_temp.k(v_owner, 'l-rdc1'), '2026-07', 120000, 'wave', null, 'confirme', '2026-07-09'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc1-2026-08'), v_owner, pg_temp.k(v_owner, 'l-rdc1'), '2026-08', 120000, 'wave', null, 'confirme', '2026-08-09'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc1-2026-09'), v_owner, pg_temp.k(v_owner, 'l-rdc1'), '2026-09', 120000, 'wave', null, 'confirme', '2026-09-09'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc2-2026-05'), v_owner, pg_temp.k(v_owner, 'l-rdc2'), '2026-05', 120000, 'wave', null, 'confirme', '2026-05-18'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc2-2026-06'), v_owner, pg_temp.k(v_owner, 'l-rdc2'), '2026-06', 120000, 'wave', null, 'confirme', '2026-06-14'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc2-2026-07'), v_owner, pg_temp.k(v_owner, 'l-rdc2'), '2026-07', 120000, 'wave', null, 'confirme', '2026-07-14'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc2-2026-08'), v_owner, pg_temp.k(v_owner, 'l-rdc2'), '2026-08', 120000, 'wave', null, 'confirme', '2026-08-14'::date),
    (pg_temp.k(v_owner, 'pay-l-rdc2-2026-09'), v_owner, pg_temp.k(v_owner, 'l-rdc2'), '2026-09', 120000, 'wave', null, 'confirme', '2026-09-14'::date),
    (pg_temp.k(v_owner, 'pay-l-1a-2026-05'), v_owner, pg_temp.k(v_owner, 'l-1a'), '2026-05', 150000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-1a-2026-06'), v_owner, pg_temp.k(v_owner, 'l-1a'), '2026-06', 150000, 'wave', null, 'confirme', '2026-06-08'::date),
    (pg_temp.k(v_owner, 'pay-l-1a-2026-07'), v_owner, pg_temp.k(v_owner, 'l-1a'), '2026-07', 150000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-1a-2026-08'), v_owner, pg_temp.k(v_owner, 'l-1a'), '2026-08', 150000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-1a-2026-09'), v_owner, pg_temp.k(v_owner, 'l-1a'), '2026-09', 150000, 'wave', null, 'confirme', '2026-09-08'::date),
    (pg_temp.k(v_owner, 'pay-l-1b-2026-05'), v_owner, pg_temp.k(v_owner, 'l-1b'), '2026-05', 200000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-1b-2026-06'), v_owner, pg_temp.k(v_owner, 'l-1b'), '2026-06', 200000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-1b-2026-07'), v_owner, pg_temp.k(v_owner, 'l-1b'), '2026-07', 200000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-1b-2026-08'), v_owner, pg_temp.k(v_owner, 'l-1b'), '2026-08', 200000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-1b-2026-09'), v_owner, pg_temp.k(v_owner, 'l-1b'), '2026-09', 200000, 'wave', null, 'confirme', '2026-09-04'::date),
    (pg_temp.k(v_owner, 'pay-l-2a-2026-05'), v_owner, pg_temp.k(v_owner, 'l-2a'), '2026-05', 150000, 'wave', null, 'confirme', '2026-05-24'::date),
    (pg_temp.k(v_owner, 'pay-l-2a-2026-06'), v_owner, pg_temp.k(v_owner, 'l-2a'), '2026-06', 150000, 'wave', null, 'confirme', '2026-06-24'::date),
    (pg_temp.k(v_owner, 'pay-l-2a-2026-07'), v_owner, pg_temp.k(v_owner, 'l-2a'), '2026-07', 150000, 'wave', null, 'confirme', '2026-07-24'::date),
    (pg_temp.k(v_owner, 'pay-l-2a-2026-08'), v_owner, pg_temp.k(v_owner, 'l-2a'), '2026-08', 150000, 'wave', null, 'confirme', '2026-08-28'::date),
    (pg_temp.k(v_owner, 'pay-l-2a-2026-09'), v_owner, pg_temp.k(v_owner, 'l-2a'), '2026-09', 150000, 'wave', null, 'confirme', '2026-09-24'::date),
    (pg_temp.k(v_owner, 'pay-l-2b-2026-05'), v_owner, pg_temp.k(v_owner, 'l-2b'), '2026-05', 150000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-2b-2026-06'), v_owner, pg_temp.k(v_owner, 'l-2b'), '2026-06', 150000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-2b-2026-07'), v_owner, pg_temp.k(v_owner, 'l-2b'), '2026-07', 150000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-2b-2026-08'), v_owner, pg_temp.k(v_owner, 'l-2b'), '2026-08', 150000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-2b-2026-09'), v_owner, pg_temp.k(v_owner, 'l-2b'), '2026-09', 150000, 'wave', null, 'confirme', '2026-09-04'::date),
    (pg_temp.k(v_owner, 'pay-l-3a-2026-05'), v_owner, pg_temp.k(v_owner, 'l-3a'), '2026-05', 150000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-3a-2026-06'), v_owner, pg_temp.k(v_owner, 'l-3a'), '2026-06', 150000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-3a-2026-07'), v_owner, pg_temp.k(v_owner, 'l-3a'), '2026-07', 150000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-3a-2026-08'), v_owner, pg_temp.k(v_owner, 'l-3a'), '2026-08', 150000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-3a-2026-09'), v_owner, pg_temp.k(v_owner, 'l-3a'), '2026-09', 150000, 'wave', null, 'confirme', '2026-09-04'::date),
    (pg_temp.k(v_owner, 'pay-l-villa-2026-05'), v_owner, pg_temp.k(v_owner, 'l-villa'), '2026-05', 600000, 'wave', null, 'confirme', '2026-05-04'::date),
    (pg_temp.k(v_owner, 'pay-l-villa-2026-06'), v_owner, pg_temp.k(v_owner, 'l-villa'), '2026-06', 600000, 'wave', null, 'confirme', '2026-06-04'::date),
    (pg_temp.k(v_owner, 'pay-l-villa-2026-07'), v_owner, pg_temp.k(v_owner, 'l-villa'), '2026-07', 600000, 'wave', null, 'confirme', '2026-07-04'::date),
    (pg_temp.k(v_owner, 'pay-l-villa-2026-08'), v_owner, pg_temp.k(v_owner, 'l-villa'), '2026-08', 600000, 'wave', null, 'confirme', '2026-08-04'::date),
    (pg_temp.k(v_owner, 'pay-l-villa-2026-09'), v_owner, pg_temp.k(v_owner, 'l-villa'), '2026-09', 600000, 'wave', null, 'confirme', '2026-09-04'::date);

  insert into public.receipts (id, owner_id, payment_id, number, issued_at) values
    (pg_temp.k(v_owner, 'r-pay-1'), v_owner, pg_temp.k(v_owner, 'pay-1'), 'Q-2026-10-0001', '2026-10-03'::date),
    (pg_temp.k(v_owner, 'r-pay-2'), v_owner, pg_temp.k(v_owner, 'pay-2'), 'Q-2026-10-0002', '2026-10-04'::date),
    (pg_temp.k(v_owner, 'r-pay-3'), v_owner, pg_temp.k(v_owner, 'pay-3'), 'Q-2026-10-0003', '2026-10-09'::date),
    (pg_temp.k(v_owner, 'r-pay-4'), v_owner, pg_temp.k(v_owner, 'pay-4'), 'Q-2026-10-0004', '2026-10-09'::date),
    (pg_temp.k(v_owner, 'r-pay-5'), v_owner, pg_temp.k(v_owner, 'pay-5'), 'Q-2026-10-0005', '2026-10-10'::date),
    (pg_temp.k(v_owner, 'r-pay-6'), v_owner, pg_temp.k(v_owner, 'pay-6'), 'Q-2026-10-0006', '2026-10-05'::date),
    (pg_temp.k(v_owner, 'r-pay-7'), v_owner, pg_temp.k(v_owner, 'pay-7'), 'Q-2026-10-0007', '2026-10-05'::date),
    (pg_temp.k(v_owner, 'r-pay-9'), v_owner, pg_temp.k(v_owner, 'pay-9'), 'Q-2026-10-0008', '2026-10-05'::date);

  insert into public.expenses (id, owner_id, property_id, unit_id, label, category, amount, date) values
    (pg_temp.k(v_owner, 'e-1'), v_owner, pg_temp.k(v_owner, 'p-teranga'), pg_temp.k(v_owner, 'u-c2'), 'Peinture C2', 'travaux', 180000, '2026-10-02'::date),
    (pg_temp.k(v_owner, 'e-2'), v_owner, pg_temp.k(v_owner, 'p-baobab'), null, 'Vidange fosse septique', 'entretien', 45000, '2026-09-21'::date);

  insert into public.interventions (id, owner_id, property_id, unit_id, label, reported_by_tenant_id, reported_at, estimated_cost, status) values
    (pg_temp.k(v_owner, 'i-1'), v_owner, pg_temp.k(v_owner, 'p-teranga'), pg_temp.k(v_owner, 'u-b1'), 'Fuite sous l''évier de la cuisine', pg_temp.k(v_owner, 't-awa'), '2026-10-07'::date, 25000, 'en_cours'),
    (pg_temp.k(v_owner, 'i-2'), v_owner, pg_temp.k(v_owner, 'p-baobab'), pg_temp.k(v_owner, 'u-1a'), 'Prise électrique hors service', pg_temp.k(v_owner, 't-ousmane'), '2026-10-10'::date, 15000, 'en_cours'),
    (pg_temp.k(v_owner, 'i-3'), v_owner, pg_temp.k(v_owner, 'p-villa'), null, 'Portail à repeindre', null, '2026-10-12'::date, 60000, 'en_cours');

  raise notice 'Jeu de départ ajouté : % biens, % lots, % locataires, % baux, % paiements, % quittances, % dépenses, % interventions.',
    3, 15, 13, 13, 73, 8, 2, 3;
end
$$;
