-- Keur Clair — profil du propriétaire : nom, numéros Wave et Orange Money, logo et signature.
--
-- Une ligne par compte. Les images sont dans l'espace de stockage privé `profils`, chacune dans un
-- dossier au nom du compte : `<owner_id>/logo-….png`, `<owner_id>/signature-….png`.
-- La table garde seulement leur chemin.
--
-- Sécurité : RLS sur la table et sur les images. Chacun ne voit et ne modifie que son profil et ses images ;
-- sans connexion, rien n'est lisible.
--
-- À exécuter une fois dans Supabase : SQL Editor → coller ce fichier → Run.

create table public.profiles (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  full_name text not null default '',
  wave_number text,
  orange_money_number text,
  logo_path text,
  signature_path text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_proprietaire on public.profiles for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

revoke all on table public.profiles from anon;
grant select, insert, update, delete on table public.profiles to authenticated;

-- ——— Images : 2 Mo au plus, PNG seulement (l'app convertit et réduit avant l'envoi) ———

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profils', 'profils', false, 2097152, array['image/png']);

create policy profils_images_proprietaire on storage.objects for all to authenticated
  using (bucket_id = 'profils' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'profils' and (storage.foldername(name))[1] = (select auth.uid())::text);
