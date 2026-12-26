import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';

import { pickImage } from './pick-image';

interface ProfileImageCardProps {
  title: string;
  hint: string;
  url: string | undefined;
  /** Enregistre la nouvelle image (PNG en base64), ou la retire si `undefined`. */
  onChange: (png: string | undefined) => Promise<void>;
}

/** Logo ou signature : aperçu, choix dans les photos du téléphone et retrait. Enregistré aussitôt. */
export function ProfileImageCard({ title, hint, url, onChange }: ProfileImageCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const run = async (action: () => Promise<void>) => {
    setError(undefined);
    setBusy(true);
    try {
      await action();
    } catch {
      setError("L'image n'a pas pu être enregistrée. Réessayez.");
    } finally {
      setBusy(false);
    }
  };

  const choose = () =>
    run(async () => {
      const png = await pickImage();
      if (png) await onChange(png);
    });

  return (
    <Card style={styles.card}>
      <View>
        <Text style={[typography.heading, styles.text]}>{title}</Text>
        <Text style={[typography.caption, styles.muted]}>{hint}</Text>
      </View>
      {url && <Image source={{ uri: url }} style={styles.image} resizeMode="contain" accessibilityLabel={title} />}
      {error && <Text style={[typography.caption, styles.error]}>{error}</Text>}
      <View style={styles.actions}>
        <Button
          label={busy ? 'Un instant…' : url ? 'Changer' : 'Choisir une image'}
          icon="image-outline"
          disabled={busy}
          onPress={choose}
        />
        {url && <Button label="Retirer" variant="secondary" disabled={busy} onPress={() => run(() => onChange(undefined))} />}
      </View>
    </Card>
  );
}

const IMAGE_HEIGHT = 120;

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
  image: {
    height: IMAGE_HEIGHT,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
