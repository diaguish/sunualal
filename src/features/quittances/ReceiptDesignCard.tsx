import * as Print from 'expo-print';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { APP_NAME } from '@/constants/app';
import * as api from '@/data/api';
import { A4 } from '@/features/argent/receipt-pdf';
import { ChoiceChips } from '@/features/argent/ChoiceChips';
import { colors, radius, ReceiptColor, receiptColors, spacing, typography } from '@/theme';
import type { Profile } from '@/types/models';

import { RECEIPT_COLOR_LABELS, RECEIPT_STYLES, receiptDocumentHtml } from './receipt-template';
import { ReceiptPreview } from './ReceiptPreview';
import { SAMPLE_RECEIPT } from './sample-receipt';

const COLOR_KEYS = Object.keys(receiptColors) as ReceiptColor[];

type Design = Pick<Profile, 'receiptStyle' | 'receiptColor'>;

interface ReceiptDesignCardProps {
  /** Le profil à montrer dans l'aperçu, saisie en cours comprise. */
  profile: Profile;
  onDesign: (design: Design) => void;
}

/** Choix du modèle et de la couleur des quittances, avec un aperçu. Enregistré aussitôt. */
export function ReceiptDesignCard({ profile, onDesign }: ReceiptDesignCardProps) {
  const style = profile.receiptStyle ?? 'classique';
  const color = profile.receiptColor ?? 'vert';
  const [error, setError] = useState<string>();
  // Un enregistrement après l'autre : le dernier choix est toujours celui qui reste.
  const saving = useRef<Promise<unknown>>(Promise.resolve());

  const choose = (design: Design) => {
    setError(undefined);
    // L'aperçu change sans attendre la réponse.
    onDesign(design);
    saving.current = saving.current
      .then(() => api.setReceiptDesign(design))
      .catch(() => setError("Votre choix n'a pas pu être enregistré. Touchez-le de nouveau."));
  };

  const showExample = async () => {
    // Fermer l'aperçu sans imprimer n'est pas une erreur.
    await Print.printAsync({ html: receiptDocumentHtml(SAMPLE_RECEIPT, APP_NAME, profile), ...A4 }).catch(() => undefined);
  };

  return (
    <Card style={styles.card}>
      <View>
        <Text style={[typography.heading, styles.text]}>Modèle de quittance</Text>
        <Text style={[typography.caption, styles.muted]}>Utilisé pour toutes vos prochaines quittances.</Text>
      </View>
      <ChoiceChips options={RECEIPT_STYLES} value={style} onChange={(receiptStyle) => choose({ receiptStyle })} />

      <Text style={[typography.bodyStrong, styles.text]}>Couleur : {RECEIPT_COLOR_LABELS[color] ?? RECEIPT_COLOR_LABELS.vert}</Text>
      <View style={styles.colors}>
        {COLOR_KEYS.map((key) => (
          <Pressable
            key={key}
            onPress={() => choose({ receiptColor: key })}
            accessibilityRole="radio"
            accessibilityLabel={RECEIPT_COLOR_LABELS[key]}
            accessibilityState={{ selected: key === color, checked: key === color }}
            style={[styles.ring, key === color && { borderColor: receiptColors[key].main }]}>
            <View style={[styles.dot, { backgroundColor: receiptColors[key].main }]} />
          </Pressable>
        ))}
      </View>

      <ReceiptPreview profile={profile} />
      {error && <Text style={[typography.body, styles.error]}>{error}</Text>}
      <Button label="Voir la page entière" icon="eye-outline" variant="secondary" style={styles.outlined} onPress={showExample} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ring: { padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: radius.pill },
  dot: { width: 34, height: 34, borderRadius: radius.pill },
  outlined: { borderWidth: 1, borderColor: colors.border },
});
