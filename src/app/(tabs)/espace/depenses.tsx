import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Screen, StatCard } from '@/components/ui';
import * as api from '@/data/api';
import { AddExpenseForm } from '@/features/patrimoine/AddExpenseForm';
import { CATEGORY_LABELS } from '@/features/patrimoine/expense-form';
import { useReloadOnFocus } from '@/features/patrimoine/use-reload-on-focus';
import { useData } from '@/hooks/use-data';
import { colors, spacing, typography } from '@/theme';
import type { Expense, ID } from '@/types/models';
import { formatDate, formatFCFA, formatPeriod } from '@/utils/format';

/** Dépenses du mois et résultat net. Maquette : « Travaux et dépenses », sans les interventions. */
export default function DepensesScreen() {
  const { data, reload } = useData(async () => {
    const [today, period, expenses, payments, properties, units] = await Promise.all([
      api.getToday(),
      api.getCurrentPeriod(),
      api.listExpenses(),
      api.listPayments(),
      api.listProperties(),
      api.listUnits(),
    ]);
    const placeOf = (propertyId: ID, unitId?: ID) =>
      [properties.find((p) => p.id === propertyId)?.name, units.find((u) => u.id === unitId)?.label].filter(Boolean);

    const spent = expenses.filter((e) => e.date.startsWith(period)).reduce((sum, e) => sum + e.amount, 0);
    const received = payments
      .filter((p) => p.period === period && p.status === 'confirme')
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      today,
      period,
      properties,
      units,
      spent,
      net: received - spent,
      expenses: [...expenses]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((expense) => ({
          expense,
          detail: [
            ...placeOf(expense.propertyId, expense.unitId),
            CATEGORY_LABELS[expense.category],
            formatDate(expense.date),
          ].join(' · '),
        })),
    };
  }, []);
  useReloadOnFocus(reload);

  const [adding, setAdding] = useState(false);

  const addExpense = async (expense: Omit<Expense, 'id'>) => {
    await api.createExpense(expense);
    setAdding(false);
    reload();
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: 'Dépenses' }} />
      <Text style={[typography.caption, styles.muted]}>Dépenses et résultat net du mois</Text>

      <Button label="Ajouter une dépense" icon="add" onPress={() => setAdding(true)} />

      {data && (
        <>
          <StatCard label="Dépenses du mois" value={data.spent} caption={formatPeriod(data.period)} />
          <StatCard label="Résultat net du mois" value={data.net} caption="Encaissé moins dépenses" />

          <Card>
            <Text style={[typography.heading, styles.text]}>Dernières dépenses</Text>
            {data.expenses.map(({ expense, detail }) => (
              <View key={expense.id} style={styles.row}>
                <View style={styles.rowText}>
                  <Text style={[typography.bodyStrong, styles.text]}>{expense.label}</Text>
                  <Text style={[typography.caption, styles.muted]}>{detail}</Text>
                </View>
                <Text style={[typography.bodyStrong, styles.text]}>{formatFCFA(expense.amount)}</Text>
              </View>
            ))}
            {data.expenses.length === 0 && (
              <Text style={[typography.body, styles.muted]}>Aucune dépense enregistrée.</Text>
            )}
          </Card>

          <AddExpenseForm
            visible={adding}
            today={data.today}
            properties={data.properties}
            units={data.units}
            onClose={() => setAdding(false)}
            onSubmit={addExpense}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  rowText: { flex: 1, gap: 2 },
});
