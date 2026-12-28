import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';

import { Button, Card, Screen } from '@/components/ui';
import * as api from '@/data/api';
import { EraseData } from '@/features/espace/EraseData';
import { parseProfileForm, ProfileFormErrors, ProfileFormValues } from '@/features/espace/profile-form';
import { ProfileImageCard } from '@/features/espace/ProfileImageCard';
import { FormField } from '@/features/patrimoine/FormField';
import { useData } from '@/hooks/use-data';
import { colors, spacing, typography } from '@/theme';
import type { Profile, ProfileImage } from '@/types/models';

/** Profil du propriétaire : nom, numéros Wave et Orange Money, logo et signature. Maquette : « Paramètres ». */
export default function ParametresScreen() {
  const { data, loading, error, reload } = useData(() => api.getProfile(), []);

  if (data) return <ProfileEditor initial={data} />;
  return (
    <Screen edges={[]}>
      {error && !loading && (
        <>
          <Text style={[typography.body, styles.error]}>Vos paramètres n’ont pas pu être chargés.</Text>
          <Button label="Réessayer" variant="secondary" onPress={reload} />
        </>
      )}
    </Screen>
  );
}

const onErased = () => {
  Alert.alert('Données effacées', 'Vous pouvez repartir de zéro en ajoutant un bien.');
  // Accueil et la pastille des notifications se rechargent en revenant dessus.
  router.navigate('/');
};

function ProfileEditor({ initial }: { initial: Profile }) {
  const [profile, setProfile] = useState(initial);
  const [values, setValues] = useState<ProfileFormValues>({
    fullName: initial.fullName,
    waveNumber: initial.waveNumber ?? '',
    orangeMoneyNumber: initial.orangeMoneyNumber ?? '',
  });
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed'>();

  const set = (field: keyof ProfileFormValues) => (text: string) => {
    setValues((v) => ({ ...v, [field]: text }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setStatus(undefined);
  };

  const save = async () => {
    const parsed = parseProfileForm(values);
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      return;
    }
    setErrors({});
    setStatus('saving');
    try {
      const saved = await api.updateProfile(parsed.profile);
      setProfile(saved);
      // Les numéros reviennent mis en forme : « 771234567 » devient « +221 77 123 45 67 ».
      setValues({
        fullName: saved.fullName,
        waveNumber: saved.waveNumber ?? '',
        orangeMoneyNumber: saved.orangeMoneyNumber ?? '',
      });
      setStatus('saved');
    } catch {
      setStatus('failed');
    }
  };

  const changeImage = (image: ProfileImage) => async (png: string | undefined) =>
    setProfile(await api.setProfileImage(image, png));

  return (
    <Screen scroll={false} edges={[]} contentStyle={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
        <Text style={[typography.caption, styles.muted]}>
          Ces informations figureront sur vos quittances et vos demandes de paiement.
        </Text>

        <Card style={styles.card}>
          <FormField
            label="Votre nom, ou celui de votre agence"
            value={values.fullName}
            onChangeText={set('fullName')}
            placeholder="Mame Diop"
            autoCapitalize="words"
            autoComplete="name"
            error={errors.fullName}
          />
          <FormField
            label="Numéro Wave"
            value={values.waveNumber}
            onChangeText={set('waveNumber')}
            placeholder="77 123 45 67"
            keyboardType="phone-pad"
            error={errors.waveNumber}
          />
          <FormField
            label="Numéro Orange Money"
            value={values.orangeMoneyNumber}
            onChangeText={set('orangeMoneyNumber')}
            placeholder="77 123 45 67"
            keyboardType="phone-pad"
            error={errors.orangeMoneyNumber}
          />
          {status === 'failed' && (
            <Text style={[typography.body, styles.error]}>L’enregistrement n’a pas abouti. Réessayez.</Text>
          )}
          {status === 'saved' && <Text style={[typography.body, styles.saved]}>Enregistré.</Text>}
          <Button
            label={status === 'saving' ? 'Enregistrement…' : 'Enregistrer'}
            fullWidth
            disabled={status === 'saving'}
            onPress={save}
          />
        </Card>

        <ProfileImageCard
          title="Logo"
          hint="En haut de vos quittances."
          url={profile.logoUrl}
          onChange={changeImage('logo')}
        />
        <ProfileImageCard
          title="Signature"
          hint="Signez sur une feuille blanche, prenez-la en photo de près, puis choisissez la photo ici."
          url={profile.signatureUrl}
          onChange={changeImage('signature')}
        />
        <EraseData onErased={onErased} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  content: { padding: spacing.lg, gap: spacing.md },
  card: { gap: spacing.md },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
  saved: { color: colors.paid },
});
