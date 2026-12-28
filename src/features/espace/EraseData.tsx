import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button, Card } from '@/components/ui';
import * as api from '@/data/api';
import { TextField } from '@/features/argent/TextField';
import { useData } from '@/hooks/use-data';
import { colors, typography } from '@/theme';

const CONFIRMATION = 'EFFACER';

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/** Efface toutes les données du propriétaire, après avoir recopié un mot : un appui par erreur ne suffit pas. */
export function EraseData({ onErased }: { onErased: () => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [erasing, setErasing] = useState(false);
  const [failed, setFailed] = useState(false);

  const { data: summary } = useData(async () => {
    const [properties, tenants, payments, receipts, expenses] = await Promise.all([
      api.listProperties(),
      api.listTenants(),
      api.listPayments(),
      api.listReceipts(),
      api.listExpenses(),
    ]);
    return [
      plural(properties.length, 'bien', 'biens'),
      plural(tenants.length, 'locataire', 'locataires'),
      plural(payments.length, 'paiement', 'paiements'),
      plural(receipts.length, 'quittance', 'quittances'),
      plural(expenses.length, 'dépense', 'dépenses'),
    ].join(', ');
  }, [open]);

  const cancel = () => {
    setOpen(false);
    setTyped('');
    setFailed(false);
  };

  const erase = async () => {
    setErasing(true);
    setFailed(false);
    try {
      await api.eraseAllData();
      onErased();
    } catch {
      setFailed(true);
      setErasing(false);
    }
  };

  return (
    <Card style={styles.card}>
      <Text style={[typography.heading, styles.danger]}>Repartir de zéro</Text>
      <Text style={[typography.caption, styles.muted]}>
        Efface vos biens, locataires, baux, paiements, quittances et dépenses. Votre compte, votre nom, vos
        numéros et vos images sont gardés.
      </Text>

      {!open ? (
        <Button label="Effacer toutes mes données" icon="trash-outline" fullWidth style={styles.button} onPress={() => setOpen(true)} />
      ) : (
        <>
          {summary && <Text style={[typography.bodyStrong, styles.text]}>Seront effacés : {summary}.</Text>}
          <Text style={[typography.body, styles.danger]}>
            C’est définitif : rien ne pourra être récupéré.
          </Text>
          <TextField
            label={`Pour confirmer, écrivez ${CONFIRMATION}`}
            value={typed}
            onChangeText={setTyped}
            placeholder={CONFIRMATION}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          {failed && (
            <Text style={[typography.body, styles.danger]}>
              L’effacement n’est pas confirmé. Vérifiez votre connexion et réessayez.
            </Text>
          )}
          <Button
            label={erasing ? 'Effacement…' : 'Effacer définitivement'}
            fullWidth
            style={styles.button}
            disabled={erasing || typed.trim().toUpperCase() !== CONFIRMATION}
            onPress={erase}
          />
          <Button label="Annuler" variant="secondary" fullWidth disabled={erasing} onPress={cancel} />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.late },
  button: { backgroundColor: colors.late },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  danger: { color: colors.late },
});
