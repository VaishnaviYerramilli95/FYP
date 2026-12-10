import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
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
import { formatCurrencyINR, formatDateTime } from '../../utils/validation';

export const TransactionHistoryScreen: React.FC<
  AppScreenProps<'TransactionHistory'>
> = ({ navigation }) => {
  const { isAuthenticated, isDemoPreview, profile, session } = useAuth();
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentUserEmail = (
    profile?.email ||
    session?.email ||
    ''
  ).toLowerCase();

  const fetchHistory = useCallback(async () => {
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
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated && !isDemoPreview) {
        void fetchHistory();
      }
    }, [isAuthenticated, isDemoPreview, fetchHistory])
  );

  return (
    <ScreenContainer>
      <Text style={styles.title}>Transaction History</Text>

      {isDemoPreview || !isAuthenticated ? (
        <ErrorMessage
          variant="warning"
          message="Demo Preview Mode: No fake transactions are shown. Sign in with a verified backend session to fetch GET /transactions/history."
        />
      ) : null}

      <ErrorMessage message={error} variant="error" />
      {loading ? <LoadingIndicator message="Loading transactions..." /> : null}

      {!loading && isAuthenticated && items.length === 0 && !error ? (
        <View style={styles.emptyCard}>
          <Ionicons
            name="receipt-outline"
            size={36}
            color={COLORS.textSecondary}
          />
          <Text style={styles.emptyText}>No transactions found yet.</Text>
        </View>
      ) : null}

      {items.map((tx) => {
        const isOutgoing =
          Boolean(currentUserEmail) &&
          tx.sender_email.toLowerCase() === currentUserEmail;
        const isIncoming =
          Boolean(currentUserEmail) &&
          tx.receiver_email.toLowerCase() === currentUserEmail &&
          !isOutgoing;

        const directionLabel = isOutgoing
          ? 'SENT'
          : isIncoming
            ? 'RECEIVED'
            : tx.transaction_type.toUpperCase();
        const amountPrefix = isOutgoing ? '- ' : isIncoming ? '+ ' : '';

        return (
          <View key={tx.transaction_id} style={styles.txCard}>
            <View style={styles.txHeader}>
              <View style={styles.directionRow}>
                <Ionicons
                  name={
                    isOutgoing
                      ? 'arrow-up-circle-outline'
                      : 'arrow-down-circle-outline'
                  }
                  size={22}
                  color={isOutgoing ? COLORS.error : COLORS.secondaryDark}
                  style={styles.directionIcon}
                />
                <Text
                  style={[
                    styles.txAmount,
                    isOutgoing ? styles.outgoingText : styles.incomingText,
                  ]}
                >
                  {amountPrefix}
                  {formatCurrencyINR(tx.amount)}
                </Text>
              </View>

              <View
                style={[
                  styles.badge,
                  isOutgoing ? styles.outgoingBadge : styles.incomingBadge,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    isOutgoing ? styles.outgoingText : styles.incomingText,
                  ]}
                >
                  {directionLabel} • {tx.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.txMeta}>From: {tx.sender_email}</Text>
            <Text style={styles.txMeta}>To: {tx.receiver_email}</Text>
            {tx.description ? (
              <Text style={styles.txMeta}>Note: {tx.description}</Text>
            ) : null}
            <Text style={styles.txDate}>{formatDateTime(tx.created_at)}</Text>
          </View>
        );
      })}

      {isAuthenticated && !loading ? (
        <PrimaryButton
          title={error ? 'Retry' : 'Refresh History'}
          iconName="refresh-outline"
          onPress={() => void fetchHistory()}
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
    marginTop: SPACING.xs,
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
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: SPACING.xs,
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  directionIcon: {
    marginRight: 6,
  },
  txAmount: {
    ...TYPOGRAPHY.subheading,
  },
  badge: {
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  incomingBadge: {
    backgroundColor: COLORS.secondaryLight,
  },
  outgoingBadge: {
    backgroundColor: COLORS.errorLight,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  incomingText: {
    color: COLORS.secondaryDark,
  },
  outgoingText: {
    color: COLORS.error,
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
