import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Screen } from '@/components/ui';
import { loadNotifications } from '@/features/notifications/notifications';
import { useData } from '@/hooks/use-data';
import { colors, radius, spacing, typography } from '@/theme';

/** Ce qui attend le propriétaire ; toucher une ligne ouvre l'écran où s'en occuper. Maquette : « Notifications ». */
export default function NotificationsScreen() {
  const { data: items, error, reload } = useData(loadNotifications, []);

  return (
    <Screen edges={['bottom']}>
      <Text style={[typography.overline, styles.muted]}>À traiter</Text>

      {items?.map((item) => (
        <Card key={item.id} style={styles.row} onPress={() => router.dismissTo(item.href)}>
          <View style={[styles.count, { backgroundColor: colors[item.background] }]}>
            <Text style={[typography.bodyStrong, { color: colors[item.color] }]}>{item.count}</Text>
          </View>
          <View style={styles.texts}>
            <Text style={[typography.bodyStrong, styles.text]}>{item.title}</Text>
            <Text style={[typography.caption, styles.muted]}>{item.detail}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Card>
      ))}

      {items?.length === 0 && (
        <Card>
          <Text style={[typography.body, styles.muted]}>Rien à traiter pour le moment.</Text>
        </Card>
      )}
      {error && !items && (
        <Card>
          <Text style={[typography.body, styles.muted]}>Chargement impossible. Vérifiez votre connexion.</Text>
          <Button label="Réessayer" onPress={reload} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  count: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
});
