import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui';
import * as api from '@/data/api';
import { AccountScreen } from '@/features/comptes/AccountScreen';
import { LinkButton } from '@/features/comptes/LinkButton';
import { ProfileImageCard } from '@/features/espace/ProfileImageCard';
import { FormField } from '@/features/patrimoine/FormField';

/** Juste après l'inscription : nom et logo, facultatifs et modifiables ensuite dans Paramètres. Pas de maquette. */
export default function BienvenueScreen() {
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  // Ouvert par un lien direct, il n'y a rien dessous : on va à l'Accueil.
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const changeLogo = async (png: string | undefined) => setLogoUrl((await api.setProfileImage('logo', png)).logoUrl);

  const save = async () => {
    const fullName = name.trim().replace(/\s+/g, ' ');
    // Le logo est déjà enregistré : sans nom, il n'y a plus rien à envoyer.
    if (!fullName) return close();
    setError(undefined);
    setSaving(true);
    try {
      const { waveNumber, orangeMoneyNumber } = await api.getProfile();
      await api.updateProfile({ fullName, waveNumber, orangeMoneyNumber });
      close();
    } catch {
      setError("Votre nom n'a pas pu être enregistré. Réessayez, ou faites-le plus tard dans Paramètres.");
      setSaving(false);
    }
  };

  return (
    <AccountScreen
      title="Personnalisez vos quittances"
      subtitle="C’est facultatif : vous pourrez le faire ou le changer plus tard dans Mon espace, Paramètres."
      error={error}
      actions={
        <>
          <Button label={saving ? 'Enregistrement…' : 'Continuer'} onPress={save} disabled={saving} fullWidth />
          <LinkButton label="Plus tard" onPress={close} disabled={saving} />
        </>
      }>
      <FormField
        label="Votre nom, ou celui de votre agence"
        value={name}
        onChangeText={setName}
        placeholder="Mame Diop"
        autoCapitalize="words"
        autoComplete="name"
      />
      <ProfileImageCard title="Logo" hint="En haut de vos quittances." url={logoUrl} onChange={changeLogo} />
    </AccountScreen>
  );
}
