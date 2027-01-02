import Ionicons from '@expo/vector-icons/Ionicons';
import { Href, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Screen } from '@/components/ui';
import * as api from '@/data/api';
import { colors, spacing, typography } from '@/theme';

const ENTRIES: { title: string; subtitle: string; href: Href }[] = [
  { title: 'Relances', subtitle: 'Messages prêts à envoyer', href: '/espace/relances' },
  { title: 'Dépenses', subtitle: 'Suivre ce que coûtent vos biens', href: '/espace/depenses' },
  { title: 'Documents', subtitle: 'Baux, états des lieux, reçus', href: '/espace/documents' },
  { title: 'Paramètres', subtitle: 'Coordonnées, logo, quittances, Wave et Orange Money', href: '/espace/parametres' },
];

/** Maquette : « Mon espace ». */
export default function MonEspaceScreen() {
  return (
    <Screen edges={[]}>
      {ENTRIES.map((entry) => (
        <Card key={entry.title} onPress={() => router.push(entry.href)} style={styles.row}>
          <View style={styles.text}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>{entry.title}</Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>{entry.subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Card>
      ))}
      {/* La navigation racine affiche alors l'écran de connexion. */}
      <Button label="Se déconnecter" icon="log-out-outline" variant="secondary" fullWidth onPress={() => api.signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, gap: spacing.xs },
});
