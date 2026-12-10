import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ErrorMessage,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { transactionService } from '../../services/api';
import { ApiError, AppScreenProps, TransactionItem } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';

export const TransactionHistoryScreen: React.FC<
  AppScreenProps<'TransactionHistory'>
> = ({ navigation }) => {
  const { isAuthenticated, isDemoPreview } = useAuth();
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await transactionService.getHistory(0, 20);
      setItems(response.transactions);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to load transaction history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && !isDemoPreview) {
      void fetchHistory();
    }
  }, [isAuthenticated, isDemoPreview]);

  return (
    <ScreenContainer>
      <Text style={styles.title}>Transaction History</Text>

      {isDemoPreview || !isAuthenticated ? (
        <ErrorMessage
          variant="warning"
          message="Demo Preview Mode: Sign in with a verified backend session to fetch GET /transactions/history."
        />
      ) : null}

      <ErrorMessage message={error} variant="error" />
      {loading ? <LoadingIndicator message="Loading transactions..." /> : null}

      {!loading && isAuthenticated && items.length === 0 && !error ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No transactions found yet.</Text>
        </View>
      ) : null}

      {items.map((tx) => (
        <View key={tx.transaction_id} style={styles.txCard}>
          <View style={styles.txHeader}>
            <Text style={styles.txAmount}>{formatCurrencyINR(tx.amount)}</Text>
            <Text style={styles.txStatus}>{tx.status.toUpperCase()}</Text>
          </View>
          <Text style={styles.txMeta}>From: {tx.sender_email}</Text>
          <Text style={styles.txMeta}>To: {tx.receiver_email}</Text>
          {tx.description ? (
            <Text style={styles.txMeta}>Note: {tx.description}</Text>
          ) : null}
          <Text style={styles.txDate}>{tx.created_at}</Text>
        </View>
      ))}

      {isAuthenticated && !loading ? (
        <PrimaryButton
          title="Refresh History"
          iconName="refresh-outline"
          onPress={fetchHistory}
          variant="secondary"
          style={styles.buttonGap}
        />
      ) : null}

      <PrimaryButton
        title="Back to Home"
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="outline"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.md,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  txCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  txHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  txAmount: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primary,
  },
  txStatus: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.secondaryDark,
  },
  txMeta: {
    ...TYPOGRAPHY.body,
    fontSize: 15,
  },
  txDate: {
    ...TYPOGRAPHY.caption,
    marginTop: 4,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
