import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { transactionService } from '../../services/api';
import { ApiError, AppScreenProps, BusinessSummaryResponse } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';

/**
 * Placeholder & API-wired screen for Member 4 (Daily Business Summary).
 * Calls GET /transactions/business/summary when authenticated as a business user.
 * Note: Member 2's endpoint currently returns all-time totals instead of today's totals.
 */
export const BusinessSummaryScreen: React.FC<
  AppScreenProps<'BusinessSummary'>
> = ({ navigation }) => {
  const { isAuthenticated, isDemoPreview, session } = useAuth();
  const [summary, setSummary] = useState<BusinessSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await transactionService.getBusinessSummary();
      setSummary(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to fetch business summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isDemoPreview && session?.accountType === 'business') {
      void loadSummary();
    }
  }, [isAuthenticated, isDemoPreview, session?.accountType, loadSummary]);

  return (
    <ScreenContainer>
      <View style={styles.headerCard}>
        <Ionicons name="storefront-outline" size={40} color={COLORS.primary} />
        <Text style={styles.title}>Business Summary</Text>
        <Text style={styles.subtitle}>
          Integration Ready for Member 4 (Daily Income & Expense Tracking)
        </Text>
      </View>

      {isDemoPreview || !isAuthenticated ? (
        <ErrorMessage
          variant="warning"
          message="Demo Preview Mode: Sign in with a verified Business account to query GET /transactions/business/summary."
        />
      ) : session?.accountType !== 'business' ? (
        <ErrorMessage
          variant="warning"
          message="Current backend restricts GET /transactions/business/summary to accounts with account_type = 'business'."
        />
      ) : null}

      <ErrorMessage message={error} variant="error" />

      {loading ? <LoadingIndicator message="Loading business summary..." /> : null}

      {summary ? (
        <View style={styles.metricsCard}>
          <Text style={styles.businessName}>{summary.business_name}</Text>
          <View style={styles.scopeBadge}>
            <Text style={styles.scopeBadgeText}>
              Scope: All-Time Totals (Daily filter Pending – Member 2)
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>All-Time Income</Text>
            <Text style={[styles.metricValue, styles.incomeText]}>
              {formatCurrencyINR(summary.total_income)} ({summary.income_transactions} txns)
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>All-Time Expenses</Text>
            <Text style={[styles.metricValue, styles.expenseText]}>
              {formatCurrencyINR(summary.total_expenses)} ({summary.expense_transactions} txns)
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Current Balance</Text>
            <Text style={styles.metricValue}>
              {formatCurrencyINR(summary.current_balance)}
            </Text>
          </View>
          <Text style={styles.noteText}>
            Note: These totals are all-time backend figures, not today-only
            daily totals. Daily summary filtering is Pending – Member 2.
          </Text>
        </View>
      ) : null}

      {isAuthenticated && session?.accountType === 'business' && !loading ? (
        <PrimaryButton
          title={error ? 'Retry' : 'Refresh Summary'}
          iconName="refresh-outline"
          onPress={() => void loadSummary()}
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
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    marginTop: SPACING.sm,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  metricsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  businessName: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  scopeBadge: {
    backgroundColor: COLORS.warningLight,
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  scopeBadgeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warning,
    fontWeight: '700',
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metricLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  metricValue: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
  },
  incomeText: {
    color: COLORS.secondaryDark,
  },
  expenseText: {
    color: COLORS.error,
  },
  noteText: {
    ...TYPOGRAPHY.caption,
    marginTop: SPACING.md,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
