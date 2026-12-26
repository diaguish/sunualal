-- Keur Clair — un même paiement envoyé deux fois n'est compté qu'une fois.
--
-- Si le réseau coupe pendant l'enregistrement, l'app affiche une erreur alors que le paiement a pu passer.
-- L'app choisit donc l'identifiant du premier paiement (`p_payment_id`) et le renvoie tel quel au nouvel essai :
-- s'il existe déjà, `record_lease_payment` renvoie le règlement enregistré, sans rien ajouter.
--
-- Remplace la fonction de 20261226000000_encaissements.sql (mêmes paramètres, mêmes droits).
-- Aucune table ni donnée existante n'est modifiée. Rejouable sans risque.

-- Un règlement au format attendu par l'app : ses paiements et leurs quittances, du mois le plus ancien au plus récent.
create or replace function public.settlement_json(p_payment_ids uuid[]) returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'payments', coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'leaseId', p.lease_id, 'period', p.period, 'amount', p.amount,
      'method', p.method, 'reference', p.reference, 'status', p.status, 'paidAt', p.paid_at
    ) order by p.period), '[]'),
    'receipts', coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'paymentId', r.payment_id, 'number', r.number, 'issuedAt', r.issued_at
    ) order by p.period), '[]')
  )
  from public.payments p
  join public.receipts r on r.payment_id = p.id
  where p.id = any (p_payment_ids)
$$;

-- Encaisse `p_amount` sur un bail. `p_period` : mois en cours sur le téléphone ("YYYY-MM").
-- `p_payment_id` : identifiant du premier paiement, choisi par l'app et gardé d'un essai à l'autre.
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
  v_known public.payments;
  v_number integer;
  v_ids uuid[] := '{}';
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

  -- Déjà enregistré ? Les paiements d'un même règlement ont le même `created_at` (l'heure de la transaction).
  select * into v_known from public.payments where id = p_payment_id and owner_id = v_owner;
  if found then
    select array_agg(id) into v_ids from public.payments
    where owner_id = v_owner and lease_id = v_known.lease_id and created_at = v_known.created_at;

    if v_known.status <> 'confirme' or v_known.lease_id <> p_lease_id or v_known.method is distinct from p_method
      or p_amount <> (select sum(amount) from public.payments where id = any (v_ids)) then
      raise exception 'Ce paiement a déjà été enregistré, avec un autre montant ou un autre mode. Vérifiez-le dans Paiements.';
    end if;
    return public.settlement_json(v_ids);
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
    v_ids := v_ids || v_payment.id;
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
    );
  end loop;

  -- L'erreur annule aussi les lignes ajoutées ci-dessus.
  if v_left > 0 then
    raise exception 'Le montant dépasse ce que le locataire doit.';
  end if;

  return public.settlement_json(v_ids);
end
$$;

-- Réservé aux propriétaires connectés (les droits de `record_lease_payment` sont conservés).
revoke execute on function public.settlement_json(uuid[]) from public, anon;
grant execute on function public.settlement_json(uuid[]) to authenticated;
