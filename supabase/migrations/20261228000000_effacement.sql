-- Keur Clair — Paramètres : effacer ses données pour repartir de zéro.
--
-- Ajoute une fonction. Aucune table ni donnée existante n'est modifiée. Rejouable sans risque.

-- Efface les biens, lots, locataires, baux, paiements, quittances et dépenses du compte connecté,
-- et de lui seul. Garde le compte et son profil (nom, numéros, images). Tout ou rien, et définitif.
create or replace function public.erase_my_data() returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
begin
  if v_owner is null then
    raise exception 'Connectez-vous pour effacer vos données.';
  end if;

  -- Même verrou que les encaissements : aucun paiement ne s'enregistre pendant l'effacement.
  perform pg_advisory_xact_lock(hashtextextended('encaissement:' || v_owner::text, 0));

  -- Dans l'ordre des liens entre tables : ce qui dépend d'une ligne part avant elle.
  delete from public.receipts where owner_id = v_owner;
  delete from public.payments where owner_id = v_owner;
  delete from public.expenses where owner_id = v_owner;
  delete from public.interventions where owner_id = v_owner;
  delete from public.leases where owner_id = v_owner;
  delete from public.tenants where owner_id = v_owner;
  delete from public.units where owner_id = v_owner;
  delete from public.properties where owner_id = v_owner;
end
$$;

revoke execute on function public.erase_my_data() from public, anon;
grant execute on function public.erase_my_data() to authenticated;
