import { Image, StyleSheet, Text, View } from 'react-native';

import { APP_NAME } from '@/constants/app';
import { colors, radius, receiptColors, spacing, typography } from '@/theme';
import type { Profile } from '@/types/models';
import { formatDate, formatFCFA, formatPeriod } from '@/utils/format';

import { SAMPLE_RECEIPT } from './sample-receipt';

const { receipt, payment, tenant, unit, property } = SAMPLE_RECEIPT;
const LINES = [
  ['Locataire', tenant?.fullName],
  ['Logement', `${unit?.label}, ${property?.name}`],
  ['Période', formatPeriod(payment.period)],
  ['Payé le', formatDate(payment.paidAt, true)],
];

/** Aperçu de la quittance, qui suit les choix et la saisie. Version simplifiée de `receiptDocumentHtml`. */
export function ReceiptPreview({ profile }: { profile: Profile }) {
  const style = profile.receiptStyle ?? 'classique';
  const { main, soft } = receiptColors[profile.receiptColor ?? 'vert'];
  const band = style === 'moderne';
  const contact = [profile.address, profile.phone && `Tél. ${profile.phone}`].filter((line) => !!line);
  const muted = [typography.caption, band ? styles.onBand : styles.muted];

  return (
    <View
      accessibilityLabel="Aperçu de votre quittance"
      style={[styles.sheet, style === 'encadre' && [styles.framed, { borderColor: main }]]}>
      <View style={[styles.head, { borderColor: main }, style === 'sobre' && styles.thin, band && [styles.band, { backgroundColor: main }]]}>
        <View style={styles.identity}>
          {profile.logoUrl && (
            <Image source={{ uri: profile.logoUrl }} style={[styles.logo, band && styles.logoOnBand]} resizeMode="contain" />
          )}
          <Text style={[typography.heading, band ? styles.onBand : { color: main }]}>
            {profile.fullName.trim() || APP_NAME}
          </Text>
          {contact.map((line) => (
            <Text key={line} style={muted}>
              {line}
            </Text>
          ))}
        </View>
        <View style={styles.number}>
          <Text style={muted}>Quittance de loyer</Text>
          <Text style={[typography.caption, styles.strong, band && styles.onBand]}>{receipt.number}</Text>
        </View>
      </View>

      <View>
        {LINES.map(([label, value]) => (
          <View key={label} style={[styles.line, style === 'encadre' && [styles.cell, { backgroundColor: soft }]]}>
            <Text style={[typography.caption, styles.label]}>{label}</Text>
            <Text style={[typography.caption, styles.value]}>{value}</Text>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.amount,
          { backgroundColor: soft },
          band && styles.amountGold,
          style === 'sobre' && [styles.amountPlain, { borderColor: main }],
        ]}>
        <Text style={[typography.caption, styles.muted]}>Montant reçu</Text>
        <Text style={[typography.heading, { color: main }]}>{formatFCFA(payment.amount)}</Text>
      </View>

      <View style={styles.sign}>
        <Text style={[typography.caption, styles.muted]}>Le bailleur</Text>
        {profile.signatureUrl && (
          <Image source={{ uri: profile.signatureUrl }} style={styles.signature} resizeMode="contain" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    padding: spacing.lg,
    gap: spacing.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
  },
  framed: { borderWidth: 3 },
  head: { flexDirection: 'row', gap: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 3 },
  thin: { borderBottomWidth: 1 },
  band: {
    marginTop: -spacing.lg,
    marginHorizontal: -spacing.lg,
    padding: spacing.lg,
    borderBottomWidth: 4,
    borderColor: colors.accent,
  },
  identity: { flex: 1, gap: 2 },
  logo: { width: 96, height: 44, marginBottom: spacing.xs },
  logoOnBand: { backgroundColor: colors.surface, borderRadius: spacing.xs },
  number: { alignItems: 'flex-end' },
  strong: { color: receiptColors.noir.main, fontWeight: '700' },
  muted: { color: colors.textMuted },
  onBand: { color: colors.textOnPrimary },
  line: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border },
  cell: { borderWidth: 1 },
  label: { width: '35%', padding: spacing.xs, color: colors.textMuted },
  value: { flex: 1, padding: spacing.xs, color: receiptColors.noir.main, backgroundColor: colors.surface },
  amount: { padding: spacing.md, borderRadius: radius.sm },
  amountGold: { backgroundColor: colors.accentSoft },
  amountPlain: { backgroundColor: colors.surface, borderRadius: 0, borderTopWidth: 1, borderBottomWidth: 1, paddingHorizontal: 0 },
  sign: { gap: spacing.xs },
  signature: { width: 120, height: 48 },
});
