-- Keur Clair — terminer un bail, supprimer un locataire ou un bien.
--
-- `ended_on` : jour du départ du locataire. Vide tant qu'il occupe le lot, même si la date de fin
-- prévue (`end_date`) est passée : un bail peut se poursuivre, c'est le propriétaire qui le termine.
--
-- Rien de ce qui a des paiements n'est supprimé : les fonctions renvoient alors `false` sans rien changer.
-- Aucune donnée existante n'est modifiée. Rejouable sans risque.
--
-- À exécuter AVANT de publier la version de l'app qui lit `ended_on`.

alter table public.leases add column if not exists ended_on date;

-- Supprime un locataire et ses baux. `false` : il a des paiements, rien n'est supprimé.
create or replace function public.delete_tenant(p_tenant_id uuid) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.payments p join public.leases l on l.id = p.lease_id
    where l.tenant_id = p_tenant_id and l.owner_id = auth.uid()
  ) then
    return false;
  end if;

  -- Ancienne table, que l'app n'utilise plus : on garde la ligne, sans le locataire.
  update public.interventions set reported_by_tenant_id = null
  where reported_by_tenant_id = p_tenant_id and owner_id = auth.uid();
  delete from public.leases where tenant_id = p_tenant_id and owner_id = auth.uid();
  delete from public.tenants where id = p_tenant_id and owner_id = auth.uid();
  return true;
end
$$;

-- Supprime un bien, ses lots et leurs baux ; les locataires restent enregistrés.
-- `false` : il a des paiements ou des dépenses, rien n'est supprimé.
create or replace function public.delete_property(p_property_id uuid) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.payments p
    join public.leases l on l.id = p.lease_id
    join public.units u on u.id = l.unit_id
    where u.property_id = p_property_id and u.owner_id = auth.uid()
  ) or exists (
    select 1 from public.expenses where property_id = p_property_id and owner_id = auth.uid()
  ) then
    return false;
  end if;

  -- Ancienne table, que l'app n'utilise plus.
  delete from public.interventions where property_id = p_property_id and owner_id = auth.uid();
  delete from public.leases where owner_id = auth.uid()
    and unit_id in (select id from public.units where property_id = p_property_id and owner_id = auth.uid());
  -- Les lots partent avec le bien (`on delete cascade`).
  delete from public.properties where id = p_property_id and owner_id = auth.uid();
  return true;
end
$$;

-- Réservé aux propriétaires connectés ; la sécurité par ligne (RLS) s'applique aussi.
revoke execute on function public.delete_tenant(uuid) from public, anon;
revoke execute on function public.delete_property(uuid) from public, anon;
grant execute on function public.delete_tenant(uuid) to authenticated;
grant execute on function public.delete_property(uuid) to authenticated;
