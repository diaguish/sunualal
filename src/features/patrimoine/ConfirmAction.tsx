import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { colors, spacing, typography } from '@/theme';

interface ConfirmActionProps {
  /** Bouton de départ, ex. « Supprimer le locataire ». */
  label: string;
  /** Ce qui va se passer, affiché avant de confirmer. */
  message: string;
  confirmLabel: string;
  /** Bouton pour renoncer, quand « Annuler » serait ambigu. */
  dismissLabel?: string;
  /** Vérifie la saisie avant de demander confirmation ; `false` arrête là. */
  onAsk?: () => boolean;
  /** Lance l'action ; une erreur affiche « n'a pas abouti » et laisse réessayer. */
  onConfirm: () => Promise<void>;
}

/** Action définitive en deux temps : on lit ce qui va se passer, puis on confirme ou on annule. */
export function ConfirmAction({ label, message, confirmLabel, dismissLabel = 'Annuler', onAsk, onConfirm }: ConfirmActionProps) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const confirm = async () => {
    setFailed(false);
    setBusy(true);
    try {
      await onConfirm();
      setAsking(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (!asking) {
    return (
      <Button
        label={label}
        variant="secondary"
        fullWidth
        style={styles.outlined}
        onPress={() => {
          setFailed(false);
          if (onAsk?.() ?? true) setAsking(true);
        }}
      />
    );
  }
  return (
    <View style={styles.root}>
      <Text style={[typography.body, styles.text]}>{message}</Text>
      {failed && <Text style={[typography.body, styles.error]}>L’opération n’a pas abouti. Réessayez.</Text>}
      <View style={styles.actions}>
        <Button label={dismissLabel} variant="secondary" style={styles.outlined} disabled={busy} onPress={() => setAsking(false)} />
        <Button label={busy ? 'Un instant…' : confirmLabel} style={styles.confirm} disabled={busy} onPress={confirm} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  text: { color: colors.text },
  error: { color: colors.late },
  outlined: { borderWidth: 1, borderColor: colors.border },
  actions: { flexDirection: 'row', gap: spacing.md },
  confirm: { flex: 1, alignSelf: 'auto', backgroundColor: colors.late },
});
