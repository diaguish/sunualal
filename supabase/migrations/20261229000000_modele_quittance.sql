-- Keur Clair — quittances personnalisées par le propriétaire.
--
-- `receipt_style` et `receipt_color` : le modèle et la couleur choisis (voir `ReceiptStyle` et `ReceiptColor`).
--   Une couleur est un nom de la liste de l'app (`receiptColors`) ou un code « #1F6FA8 ».
-- `address` et `phone` : les coordonnées écrites en haut de la quittance, facultatives.
--
-- Ajoute quatre colonnes à `profiles`, déjà protégée par RLS. Aucune donnée existante n'est modifiée.
-- Rejouable sans risque.
--
-- À exécuter AVANT de publier la version de l'app qui lit ces colonnes.

alter table public.profiles
  add column if not exists receipt_style text not null default 'classique'
    check (receipt_style in ('classique', 'moderne', 'sobre', 'encadre')),
  add column if not exists receipt_color text not null default 'vert'
    check (receipt_color ~ '^([a-z]{1,20}|#[0-9A-F]{6})$'),
  add column if not exists address text,
  add column if not exists phone text;
