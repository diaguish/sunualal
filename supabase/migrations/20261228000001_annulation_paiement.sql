-- Keur Clair — annuler un paiement saisi par erreur.
--
-- Un paiement annulé n'est pas supprimé : il garde sa ligne et sa quittance, avec le statut `annule`.
-- Il ne compte plus nulle part (seul `confirme` compte), et son numéro de quittance ne resservira jamais.
--
-- Aucune donnée existante n'est modifiée. Rejouable sans risque.
-- À exécuter AVANT de publier la version de l'app qui annule des paiements.

alter table public.payments drop constraint if exists payments_status_check;
alter table public.payments add constraint payments_status_check check (status in ('confirme', 'a_verifier', 'annule'));
alter table public.payments add column if not exists cancelled_at timestamptz;

-- Annule les paiements d'un même règlement, tous ou aucun. Déjà annulés : sans effet, réessayer est sans risque.
create or replace function public.cancel_payments(p_payment_ids uuid[]) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_found integer;
  v_leases integer;
begin
  if v_owner is null then
    raise exception 'Connectez-vous pour annuler un paiement.';
  end if;

  -- Même verrou que les encaissements : aucun paiement ne s'enregistre pendant l'annulation.
  perform pg_advisory_xact_lock(hashtextextended('encaissement:' || v_owner::text, 0));

  select count(*), count(distinct lease_id) into v_found, v_leases
  from public.payments
  where id = any (p_payment_ids) and owner_id = v_owner and status in ('confirme', 'annule');

  if v_found = 0 or v_found <> (select count(distinct x) from unnest(p_payment_ids) as x) then
    raise exception 'Paiement introuvable.';
  end if;
  if v_leases > 1 then
    raise exception 'Ces paiements ne concernent pas le même bail.';
  end if;

  update public.payments set status = 'annule', cancelled_at = now()
  where id = any (p_payment_ids) and owner_id = v_owner and status = 'confirme';
end
$$;

revoke execute on function public.cancel_payments(uuid[]) from public, anon;
grant execute on function public.cancel_payments(uuid[]) to authenticated;
