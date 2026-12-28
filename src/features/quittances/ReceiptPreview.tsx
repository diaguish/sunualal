import { Image, StyleSheet, Text, View } from 'react-native';

import { APP_NAME } from '@/constants/app';
import { colors, radius, receiptColors, spacing, typography } from '@/theme';
import type { Profile } from '@/types/models';

import { DetailRow, housingRows, receiptPalette, receiptTitle, settlementRows } from './receipt-details';
import { SAMPLE_RECEIPT } from './sample-receipt';

const { receipt, tenant } = SAMPLE_RECEIPT;

/** Aperçu de la quittance, qui suit les choix et la saisie. Même contenu que `receiptDocumentHtml`, sans la phrase légale. */
export function ReceiptPreview({ profile }: { profile: Profile }) {
  const style = profile.receiptStyle ?? 'classique';
  const { main, soft } = receiptPalette(profile);
  const band = style === 'moderne';
  const plain = style === 'sobre';
  const name = profile.fullName.trim();
  const role = [typography.overline, { color: main }];

  const table = (rows: DetailRow[], heading?: string) => (
    <View style={[styles.table, { borderColor: main }, (band || plain) && styles.openTable]}>
      {heading && (
        <Text
          style={[
            typography.caption,
            styles.tableHeading,
            plain ? [styles.plainHeading, { color: main, borderColor: main }] : { backgroundColor: main },
          ]}>
          {heading}
        </Text>
      )}
      {rows.map(({ label, value, total }) => (
        <View key={label} style={[styles.row, total && !plain && { backgroundColor: band ? colors.accentSoft : soft }]}>
          <Text style={[typography.caption, styles.ink, styles.label, total && styles.bold]}>{label}</Text>
          <Text style={[typography.caption, styles.ink, styles.value, total && styles.bold]}>{value}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <View
      accessibilityLabel="Aperçu de votre quittance"
      style={[styles.sheet, style === 'encadre' && [styles.framed, { borderColor: main }]]}>
      <View style={[styles.head, band && [styles.band, { backgroundColor: main }], plain && [styles.thin, { borderColor: main }]]}>
        {profile.logoUrl ? (
          <Image source={{ uri: profile.logoUrl }} style={[styles.logo, band && styles.logoOnBand]} resizeMode="contain" />
        ) : (
          <Text style={[typography.heading, styles.brand, band ? styles.onBand : { color: main }]}>{name || APP_NAME}</Text>
        )}
        <Text style={[typography.caption, band ? styles.onBand : styles.muted]}>N° {receipt.number}</Text>
      </View>

      <Text style={[typography.heading, styles.title, { color: main }]}>{receiptTitle(SAMPLE_RECEIPT)}</Text>

      <View style={styles.parties}>
        <View style={styles.party}>
          <Text style={role}>Bailleur</Text>
          <Text style={[typography.caption, styles.ink, styles.bold]}>{name || '—'}</Text>
          {[profile.address, profile.phone].map((line) =>
            line ? (
              <Text key={line} style={[typography.caption, styles.ink]}>
                {line}
              </Text>
            ) : null,
          )}
        </View>
        <View style={[styles.party, styles.right]}>
          <Text style={role}>Locataire</Text>
          <Text style={[typography.caption, styles.ink, styles.bold]}>{tenant?.fullName}</Text>
        </View>
      </View>

      {table(housingRows(SAMPLE_RECEIPT))}
      {table(settlementRows(SAMPLE_RECEIPT), 'Détail du règlement')}

      <View style={styles.sign}>
        <Text style={[typography.caption, styles.muted]}>Signature du bailleur</Text>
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
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  thin: { borderBottomWidth: 1, paddingBottom: spacing.sm },
  band: {
    marginTop: -spacing.lg,
    marginHorizontal: -spacing.lg,
    padding: spacing.lg,
    borderBottomWidth: 4,
    borderColor: colors.accent,
  },
  brand: { flex: 1 },
  logo: { width: 96, height: 44 },
  logoOnBand: { backgroundColor: colors.surface, borderRadius: spacing.xs },
  title: { textAlign: 'center', textTransform: 'uppercase' },
  ink: { color: receiptColors.noir.main },
  bold: { fontWeight: '700' },
  muted: { color: colors.textMuted },
  onBand: { color: colors.textOnPrimary },
  parties: { flexDirection: 'row', gap: spacing.md },
  party: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end' },
  table: { borderWidth: 1, borderRadius: spacing.xs, overflow: 'hidden' },
  openTable: { borderLeftWidth: 0, borderRightWidth: 0, borderRadius: 0 },
  tableHeading: { padding: spacing.xs, textAlign: 'center', fontWeight: '700', color: colors.textOnPrimary },
  plainHeading: { borderBottomWidth: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, padding: spacing.xs, borderBottomWidth: 1, borderColor: colors.border },
  label: { flexShrink: 1 },
  value: { flexShrink: 1, textAlign: 'right' },
  sign: { alignItems: 'flex-end', gap: spacing.xs },
  signature: { width: 120, height: 48 },
});
