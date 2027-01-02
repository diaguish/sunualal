import * as Print from 'expo-print';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { APP_NAME } from '@/constants/app';
import * as api from '@/data/api';
import { A4 } from '@/features/argent/receipt-pdf';
import { ChoiceChips } from '@/features/argent/ChoiceChips';
import { colors, spacing, typography } from '@/theme';
import type { Profile } from '@/types/models';

import { ColorPicker } from './ColorPicker';
import { RECEIPT_STYLES, receiptDocumentHtml } from './receipt-template';
import { ReceiptPreview } from './ReceiptPreview';
import { SAMPLE_RECEIPT } from './sample-receipt';

type Design = Pick<Profile, 'receiptStyle' | 'receiptColor'>;

interface ReceiptDesignCardProps {
  /** Le profil à montrer dans l'aperçu, saisie en cours comprise. */
  profile: Profile;
  onDesign: (design: Design) => void;
}

/** Choix du modèle et de la couleur des quittances, avec un aperçu. Enregistré aussitôt. */
export function ReceiptDesignCard({ profile, onDesign }: ReceiptDesignCardProps) {
  const style = profile.receiptStyle ?? 'classique';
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

      <ColorPicker value={profile.receiptColor ?? 'vert'} onChange={(receiptColor) => choose({ receiptColor })} />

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
  outlined: { borderWidth: 1, borderColor: colors.border },
});
