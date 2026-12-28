import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui';
import * as api from '@/data/api';
import { AccountScreen } from '@/features/comptes/AccountScreen';
import { LinkButton } from '@/features/comptes/LinkButton';
import { ContactFields } from '@/features/espace/ContactFields';
import { parseProfileForm, ProfileFormErrors, profileFormValues, ProfileFormValues } from '@/features/espace/profile-form';
import { ProfileImageCard } from '@/features/espace/ProfileImageCard';
import { ReceiptDesignCard } from '@/features/quittances/ReceiptDesignCard';
import type { Profile, ProfileImage } from '@/types/models';

// Compte tout neuf : rien n'est encore enregistré.
const EMPTY: Profile = { fullName: '' };

/** Juste après l'inscription : ses quittances, facultatif et modifiable ensuite dans Paramètres. Pas de maquette. */
export default function BienvenueScreen() {
  const [profile, setProfile] = useState(EMPTY);
  const [values, setValues] = useState(() => profileFormValues(EMPTY));
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  // Ouvert par un lien direct, il n'y a rien dessous : on va à l'Accueil.
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const set = (field: keyof ProfileFormValues) => (text: string) => {
    setValues((v) => ({ ...v, [field]: text }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const changeImage = (image: ProfileImage) => async (png: string | undefined) =>
    setProfile(await api.setProfileImage(image, png));

  const save = async () => {
    const parsed = parseProfileForm(values, false);
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      setError('Vérifiez le numéro de téléphone, plus haut.');
      return;
    }
    const { fullName, address, phone } = parsed.profile;
    // Les images, le modèle et la couleur sont déjà enregistrés : sans coordonnées, il n'y a plus rien à envoyer.
    if (!fullName && !address && !phone) return close();
    setError(undefined);
    setSaving(true);
    try {
      const { waveNumber, orangeMoneyNumber } = await api.getProfile();
      await api.updateProfile({ fullName, address, phone, waveNumber, orangeMoneyNumber });
      close();
    } catch {
      setError("Vos coordonnées n'ont pas pu être enregistrées. Réessayez, ou faites-le plus tard dans Paramètres.");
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
      <ContactFields values={values} errors={errors} onChange={set} />
      <ProfileImageCard
        title="Logo"
        hint="En haut de vos quittances."
        url={profile.logoUrl}
        onChange={changeImage('logo')}
      />
      <ProfileImageCard
        title="Signature ou cachet"
        hint="Signez ou tamponnez une feuille blanche, prenez-la en photo de près, puis choisissez la photo ici."
        url={profile.signatureUrl}
        onChange={changeImage('signature')}
      />
      <ReceiptDesignCard
        profile={{ ...profile, fullName: values.fullName, address: values.address, phone: values.phone }}
        onDesign={(design) => setProfile((p) => ({ ...p, ...design }))}
      />
    </AccountScreen>
  );
}
