-- Keur Clair — encaissements : enregistrer un règlement et confirmer un paiement déclaré.
--
-- Un règlement peut toucher plusieurs mois et crée une quittance par mois. Ces fonctions font tout
-- en une seule fois : si une étape échoue, rien n'est enregistré.
--
-- Même règle que `outstandingMonths` et `allocateOldestFirst` (src/domain/rent.ts) :
-- l'argent règle les mois dus les plus anciens d'abord. Si la règle change, modifier les deux.
--
-- Sécurité : `security invoker`, donc les règles RLS s'appliquent. Un propriétaire n'encaisse
-- que sur ses propres baux.
--
-- N'ajoute que des fonctions : aucune table ni donnée existante n'est modifiée. Rejouable sans risque.

-- Encaisse `p_amount` sur un bail. `p_period` : mois en cours sur le téléphone ("YYYY-MM").
-- `p_payment_id` : identifiant à donner au premier paiement (utilisé par `confirm_payment`).
create or replace function public.record_lease_payment(
  p_lease_id uuid,
  p_amount integer,
  p_method text,
  p_reference text,
  p_paid_at date,
  p_period text,
  p_payment_id uuid default null
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_lease public.leases;
  v_first text;
  v_month record;
  v_left integer := p_amount;
  v_payment public.payments;
  v_receipt public.receipts;
  v_number integer;
  v_payments jsonb := '[]';
  v_receipts jsonb := '[]';
begin
  if v_owner is null then
    raise exception 'Connectez-vous pour enregistrer un paiement.';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Le montant doit être supérieur à zéro.';
  end if;
  if p_period is null or p_period !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
    raise exception 'Mois invalide.';
  end if;

  -- Un seul encaissement à la fois par propriétaire : ni mois payé deux fois, ni numéro en double.
  perform pg_advisory_xact_lock(hashtextextended('encaissement:' || v_owner::text, 0));

  select * into v_lease from public.leases where id = p_lease_id and owner_id = v_owner;
  if not found then
    raise exception 'Bail introuvable.';
  end if;

  -- Les mois suivis commencent au premier paiement enregistré, tous baux confondus (`trackedPeriods`).
  select least(min(period), p_period) into v_first from public.payments where owner_id = v_owner;

  for v_month in
    select d.period, d.remaining
    from (
      select
        to_char(m, 'YYYY-MM') as period,
        m::date + (v_lease.due_day - 1) as due,
        v_lease.rent - coalesce((
          select sum(p.amount) from public.payments p
          where p.owner_id = v_owner and p.lease_id = v_lease.id
            and p.period = to_char(m, 'YYYY-MM') and p.status = 'confirme'
        ), 0) as remaining
      from generate_series((v_first || '-01')::timestamp, (p_period || '-01')::timestamp, interval '1 month') as m
    ) d
    where d.remaining > 0 and d.due between v_lease.start_date and v_lease.end_date
    order by d.period
  loop
    exit when v_left = 0;

    insert into public.payments (id, owner_id, lease_id, period, amount, method, reference, status, paid_at)
    values (
      coalesce(p_payment_id, gen_random_uuid()), v_owner, v_lease.id, v_month.period,
      least(v_left, v_month.remaining), p_method, nullif(trim(p_reference), ''), 'confirme', p_paid_at
    )
    returning * into v_payment;
    p_payment_id := null;
    v_left := v_left - v_payment.amount;

    -- Numéro : Q-<mois du loyer>-<rang dans ce mois>, ex. « Q-2026-10-0012 ».
    select coalesce(max(substring(r.number from '^Q-[0-9]{4}-[0-9]{2}-([0-9]{1,9})$')::integer), 0) + 1
    into v_number
    from public.receipts r
    where r.owner_id = v_owner and r.number like 'Q-' || v_month.period || '-%';

    insert into public.receipts (owner_id, payment_id, number, issued_at)
    values (
      v_owner, v_payment.id,
      'Q-' || v_month.period || '-' || lpad(v_number::text, greatest(4, length(v_number::text)), '0'),
      p_paid_at
    )
    returning * into v_receipt;

    v_payments := v_payments || jsonb_build_object(
      'id', v_payment.id, 'leaseId', v_payment.lease_id, 'period', v_payment.period, 'amount', v_payment.amount,
      'method', v_payment.method, 'reference', v_payment.reference, 'status', v_payment.status, 'paidAt', v_payment.paid_at
    );
    v_receipts := v_receipts || jsonb_build_object(
      'id', v_receipt.id, 'paymentId', v_receipt.payment_id, 'number', v_receipt.number, 'issuedAt', v_receipt.issued_at
    );
  end loop;

  -- L'erreur annule aussi les lignes ajoutées ci-dessus.
  if v_left > 0 then
    raise exception 'Le montant dépasse ce que le locataire doit.';
  end if;

  return jsonb_build_object('payments', v_payments, 'receipts', v_receipts);
end
$$;

-- Confirme un paiement mobile money déclaré par un locataire, puis l'encaisse comme tout règlement.
-- S'il est déjà confirmé (double appui, deux téléphones), ne fait rien et renvoie des listes vides.
create or replace function public.confirm_payment(p_payment_id uuid, p_period text) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_declared public.payments;
begin
  if v_owner is null then
    raise exception 'Connectez-vous pour confirmer un paiement.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('encaissement:' || v_owner::text, 0));

  -- La déclaration est remplacée par ses paiements confirmés ; le premier garde son identifiant.
  delete from public.payments
  where id = p_payment_id and owner_id = v_owner and status = 'a_verifier'
  returning * into v_declared;
  if not found then
    return jsonb_build_object('payments', '[]'::jsonb, 'receipts', '[]'::jsonb);
  end if;

  return public.record_lease_payment(
    v_declared.lease_id, v_declared.amount, v_declared.method, v_declared.reference,
    v_declared.paid_at, p_period, v_declared.id
  );
end
$$;

-- Réservé aux propriétaires connectés.
revoke execute on function public.record_lease_payment(uuid, integer, text, text, date, text, uuid) from public, anon;
revoke execute on function public.confirm_payment(uuid, text) from public, anon;
grant execute on function public.record_lease_payment(uuid, integer, text, text, date, text, uuid) to authenticated;
grant execute on function public.confirm_payment(uuid, text) to authenticated;
