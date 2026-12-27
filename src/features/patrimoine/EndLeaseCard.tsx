import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui';
import * as api from '@/data/api';
import { colors, spacing, typography } from '@/theme';
import type { Lease, Payment } from '@/types/models';
import { formatDate, formatFCFA } from '@/utils/format';

import { ConfirmAction } from './ConfirmAction';
import { FormField } from './FormField';
import { owedAtDeparture, parseDeparture } from './lease-end';
import { isoToInput } from './tenant-form';

interface EndLeaseCardProps {
  lease: Lease;
  /** « Résidence Teranga · A1 ». */
  place: string;
  payments: Payment[];
  period: string;
  today: string;
  onEnded: () => void;
}

/** Terminer un bail : jour du départ, puis confirmation. L'historique est gardé. */
export function EndLeaseCard({ lease, place, payments, period, today, onEnded }: EndLeaseCardProps) {
  const [text, setText] = useState(isoToInput(today));
  const [error, setError] = useState<string>();
  const [endedOn, setEndedOn] = useState(today);

  const check = () => {
    const parsed = parseDeparture(text, lease, today);
    if ('error' in parsed) {
      setError(parsed.error);
      return false;
    }
    setEndedOn(parsed.endedOn);
    return true;
  };

  const owed = owedAtDeparture(lease, endedOn, payments, period);

  return (
    <Card style={styles.card}>
      <Text style={[typography.heading, styles.text]}>{place}</Text>
      <Text style={[typography.caption, styles.muted]}>
        {formatFCFA(lease.rent)} par mois, depuis le {formatDate(lease.startDate, true)}
      </Text>
      <FormField
        label="Jour du départ"
        value={text}
        onChangeText={(value) => {
          setText(value);
          setError(undefined);
        }}
        placeholder="JJ/MM/AAAA"
        keyboardType="numbers-and-punctuation"
        error={error}
      />
      {/* `key` : changer la date après avoir lu le message oblige à le relire. */}
      <ConfirmAction
        key={text}
        label="Terminer le bail"
        message={[
          `Départ le ${formatDate(endedOn, true)} : le lot redevient libre. Les paiements et les quittances sont gardés.`,
          owed > 0 ? `Il reste ${formatFCFA(owed)} à régler.` : '',
          'Vous ne pourrez pas revenir en arrière.',
        ]
          .filter(Boolean)
          .join(' ')}
        confirmLabel="Terminer le bail"
        onAsk={check}
        onConfirm={async () => {
          await api.endLease(lease, endedOn);
          onEnded();
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
});
