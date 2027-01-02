import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card } from '@/components/ui';
import { APP_NAME } from '@/constants/app';
import * as api from '@/data/api';
import { PAYMENT_METHOD_LABELS, sameSettlement } from '@/domain/rent';
import { monthLabel, whatsappUrl } from '@/features/argent/payment';
import { buildReceiptViews, cancellationText, ofPeriod, receiptPlace, receiptText } from '@/features/argent/receipts';
import { shareReceiptPdf } from '@/features/argent/share-receipt';
import { useClosePayment } from '@/features/argent/use-close-payment';
import { refreshNotificationCount } from '@/features/notifications/use-notification-count';
import { ConfirmAction } from '@/features/patrimoine/ConfirmAction';
import { useData } from '@/hooks/use-data';
import { colors, radius, spacing, typography } from '@/theme';
import { formatDate, formatFCFA } from '@/utils/format';

/** Une quittance, telle que le locataire la reçoit. Ouverte depuis Quittances ou « Paiement enregistré ». */
export default function QuittanceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [sharing, setSharing] = useState(false);

  const { data, loading, reload } = useData(async () => {
    const [receipts, payments, leases, tenants, units, properties, profile] = await Promise.all([
      api.listReceipts(),
      api.listPayments(),
      api.listLeases(),
      api.listTenants(),
      api.listUnits(),
      api.listProperties(),
      api.getProfile(),
    ]);
    const views = buildReceiptViews(receipts, payments, leases, tenants, units, properties);
    const view = views.find((v) => v.receipt.id === id);
    // Un règlement de plusieurs mois s'annule en entier : c'est une seule somme reçue.
    const ids = view ? sameSettlement(view.payment, payments).map((p) => p.id) : [];
    const settlement = views
      .filter((v) => ids.includes(v.payment.id))
      .sort((a, b) => a.payment.period.localeCompare(b.payment.period));
    return { view, settlement, profile };
  }, [id]);

  const closePayment = useClosePayment();
  // Annulée, elle ferme tout : « Paiement enregistré », dessous, n'a plus de sens.
  const close = () => (router.canGoBack() && !data?.view?.cancelled ? router.back() : closePayment());

  if (!data?.view) {
    return (
      <SafeAreaView style={styles.root} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Quittance' }} />
        <View style={styles.content}>
          {!loading && <Text style={[typography.body, styles.muted]}>Cette quittance est introuvable.</Text>}
          <Button label="Fermer" variant="secondary" fullWidth onPress={close} />
        </View>
      </SafeAreaView>
    );
  }

  const { view, settlement, profile } = data;
  const { receipt, payment, tenant, property } = view;
  const text = view.cancelled ? cancellationText(settlement) : receiptText(view);
  const title = view.cancelled ? 'Quittance annulée' : view.partial ? 'Reçu d’acompte' : undefined;

  const sendWhatsApp = async () => {
    if (!tenant?.phone) return;
    try {
      await Linking.openURL(whatsappUrl(tenant.phone, text));
    } catch {
      Alert.alert('WhatsApp indisponible', 'Impossible d’ouvrir WhatsApp sur cet appareil.');
    }
  };

  const sharePdf = async () => {
    setSharing(true);
    try {
      // Demandé à chaque fois : les adresses du logo et de la signature expirent.
      await shareReceiptPdf(view, APP_NAME, await api.getProfile());
    } catch {
      Alert.alert('PDF indisponible', 'La quittance n’a pas pu être générée. Réessayez.');
    } finally {
      setSharing(false);
    }
  };

  const cancel = async () => {
    await api.cancelPayments(settlement.map((v) => v.payment.id));
    reload();
    refreshNotificationCount();
  };

  const total = settlement.reduce((sum, v) => sum + v.payment.amount, 0);
  const cancelMessage =
    settlement.length > 1
      ? `Ce règlement de ${formatFCFA(total)} couvre ${settlement.length} mois : ${settlement
          .map((v) => `${monthLabel(v.payment.period)} (${formatFCFA(v.payment.amount)})`)
          .join(', ')}. Tout sera annulé : ces mois redeviennent dus et leurs quittances ne seront plus valables.`
      : `Le paiement de ${formatFCFA(total)} sera annulé : la somme redevient due et cette quittance ne sera plus valable.`;

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <Stack.Screen options={{ title: title ?? 'Quittance' }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.document}>
          {profile.logoUrl && <Image source={{ uri: profile.logoUrl }} style={styles.logo} resizeMode="contain" />}
          <Text style={[typography.overline, styles.muted]}>{title ?? 'Quittance de loyer'}</Text>
          <Text style={[typography.title, styles.text]}>{receipt.number}</Text>
          <Text style={[typography.caption, styles.muted]}>Émise le {formatDate(receipt.issuedAt, true)}</Text>

          <View style={styles.divider} />

          {!!profile.fullName && <Field label="Bailleur" value={profile.fullName} />}
          <Field label="Locataire" value={tenant?.fullName ?? '—'} />
          <Field label="Logement" value={[receiptPlace(view), property?.address].filter(Boolean).join(', ')} />
          <Field label="Période" value={`Loyer ${ofPeriod(payment.period)} · ${formatFCFA(view.lease.rent)}`} />
          <Field
            label="Mode de règlement"
            value={`${PAYMENT_METHOD_LABELS[payment.method]}${payment.reference ? ` · réf. ${payment.reference}` : ''}`}
          />

          <View style={styles.amount}>
            <Text style={[typography.caption, styles.muted]}>Montant reçu le {formatDate(payment.paidAt, true)}</Text>
            <Text style={[typography.display, styles.text]}>{formatFCFA(payment.amount)}</Text>
          </View>

          <Text
            style={[
              typography.bodyStrong,
              { color: view.cancelled || view.remaining > 0 ? colors.late : colors.paid },
            ]}>
            {view.cancelled
              ? 'Paiement annulé : ce document n’est plus valable'
              : view.remaining > 0
                ? `Reste dû sur ce mois : ${formatFCFA(view.remaining)}`
                : 'Loyer du mois entièrement réglé'}
          </Text>

          {profile.signatureUrl && (
            <View style={styles.field}>
              <Text style={[typography.caption, styles.muted]}>Le bailleur</Text>
              <Image source={{ uri: profile.signatureUrl }} style={styles.signature} resizeMode="contain" />
            </View>
          )}

          <Text style={[typography.caption, styles.muted]}>Document généré par {APP_NAME}.</Text>
        </Card>

        <View style={styles.actions}>
          {view.cancelled ? (
            <Button
              label="Saisir le bon paiement"
              icon="add"
              fullWidth
              onPress={() => router.push({ pathname: '/paiement/nouveau', params: { leaseId: view.lease.id } })}
            />
          ) : (
            <Button
              label={sharing ? 'Préparation du PDF…' : 'Partager le PDF'}
              icon="document-outline"
              fullWidth
              disabled={sharing}
              onPress={sharePdf}
            />
          )}
          <Button
            label={view.cancelled ? 'Prévenir le locataire' : 'Message WhatsApp'}
            icon="logo-whatsapp"
            variant="secondary"
            fullWidth
            style={styles.outlined}
            disabled={!tenant?.phone}
            onPress={sendWhatsApp}
          />
          {!view.cancelled && (
            <ConfirmAction
              label="Annuler ce paiement"
              message={cancelMessage}
              confirmLabel="Oui, annuler"
              dismissLabel="Garder"
              onConfirm={cancel}
            />
          )}
          <Button label="Fermer" variant="secondary" fullWidth onPress={close} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={[typography.caption, styles.muted]}>{label}</Text>
      <Text style={[typography.body, styles.text]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  document: { gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  divider: { height: 1, backgroundColor: colors.border },
  field: { gap: 2 },
  logo: { width: 140, height: 56, alignSelf: 'flex-start' },
  signature: { width: 160, height: 64 },
  amount: { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  actions: { gap: spacing.sm },
  outlined: { borderWidth: 1, borderColor: colors.border },
});
