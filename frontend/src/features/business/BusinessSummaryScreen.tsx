import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import { transactionService } from '../../services/api';
import { formatAmountForSpeech } from '../../services/speech';
import { ApiError, AppScreenProps, BusinessSummaryResponse } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';

export const BusinessSummaryScreen: React.FC<
  AppScreenProps<'BusinessSummary'>
> = ({ navigation, route }) => {
  const { isAuthenticated, isDemoPreview } = useAuth();
  const { activeAccount } = useBankAccounts();
  const { language, t, speak } = useLanguage();
  const [summary, setSummary] = useState<BusinessSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoSpoken, setAutoSpoken] = useState(false);

  const isBusinessActive = activeAccount?.accountType === 'business';

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await transactionService.getBusinessSummary('today');
      setSummary(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || t.business.loadFailedError);
    } finally {
      setLoading(false);
    }
  }, [t.business.loadFailedError]);

  useEffect(() => {
    if (isAuthenticated && !isDemoPreview && isBusinessActive) {
      void loadSummary();
    } else {
      setSummary(null);
    }
  }, [isAuthenticated, isDemoPreview, isBusinessActive, loadSummary]);

  const isDailyScope = Boolean(
    summary &&
      (summary.period === 'today' ||
        summary.summary_date ||
        summary.today_income !== undefined)
  );

  const incomeValue = summary
    ? summary.today_income ?? summary.total_income
    : '0.00';
  const expenseValue = summary
    ? summary.today_expenses ?? summary.total_expenses
    : '0.00';
  const netBalanceValue = summary
    ? summary.net_balance ??
      (
        Number.parseFloat(incomeValue || '0') -
        Number.parseFloat(expenseValue || '0')
      ).toFixed(2)
    : '0.00';
  const totalTxCount = summary
    ? summary.transaction_count ??
      summary.income_transactions + summary.expense_transactions
    : 0;

  const speechText = summary
    ? `${isDailyScope ? t.business.todaySpeechPrefix : ''} ${
        summary.business_name
      }. ${
        isDailyScope ? t.business.dailyIncome : t.business.allTimeIncome
      }: ${formatAmountForSpeech(incomeValue, language)}. ${
        isDailyScope ? t.business.dailyExpenses : t.business.allTimeExpenses
      }: ${formatAmountForSpeech(expenseValue, language)}. ${
        t.business.netBalance
      }: ${formatAmountForSpeech(netBalanceValue, language)}. ${
        t.business.transactionCount
      }: ${totalTxCount}.`
    : `${t.business.screenTitle}. ${t.business.subtitle}`;

  useEffect(() => {
    if (route.params?.autoSpeak && summary && isBusinessActive && !autoSpoken) {
      setAutoSpoken(true);
      void speak(speechText);
    }
  }, [route.params?.autoSpeak, summary, isBusinessActive, autoSpoken, speak, speechText]);

  return (
    <ScreenContainer>
      <View style={styles.headerCard}>
        <Ionicons name="storefront-outline" size={40} color={COLORS.primary} />
        <Text style={styles.title}>{t.business.screenTitle}</Text>
        <Text style={styles.subtitle}>{t.business.subtitle}</Text>
      </View>

      <VoiceActionButton
        mode="speak"
        label={t.business.readSummaryAloud}
        textToSpeak={speechText}
        style={styles.buttonGap}
      />

      {!isBusinessActive ? (
        <ErrorMessage variant="warning" message={t.business.notBusinessNotice} />
      ) : isDemoPreview || !isAuthenticated ? (
        <ErrorMessage variant="warning" message={t.business.demoNotice} />
      ) : null}

      <ErrorMessage message={error} variant="error" />

      {loading ? <LoadingIndicator message={t.common.loading} /> : null}

      {summary && isBusinessActive ? (
        <View style={styles.metricsCard}>
          <Text style={styles.businessName}>{summary.business_name}</Text>
          <View
            style={[
              styles.scopeBadge,
              isDailyScope ? styles.dailyBadge : styles.allTimeBadge,
            ]}
          >
            <Text
              style={[
                styles.scopeBadgeText,
                isDailyScope ? styles.dailyBadgeText : styles.allTimeBadgeText,
              ]}
            >
              {isDailyScope
                ? `${t.business.scopeBadgeDaily}${
                    summary.summary_date ? ` (${summary.summary_date})` : ''
                  }`
                : t.business.scopeBadge}
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>
              {isDailyScope ? t.business.dailyIncome : t.business.allTimeIncome}
            </Text>
            <Text style={[styles.metricValue, styles.incomeText]}>
              {formatCurrencyINR(incomeValue)} ({summary.income_transactions}{' '}
              {t.business.txnsSuffix})
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>
              {isDailyScope
                ? t.business.dailyExpenses
                : t.business.allTimeExpenses}
            </Text>
            <Text style={[styles.metricValue, styles.expenseText]}>
              {formatCurrencyINR(expenseValue)} ({summary.expense_transactions}{' '}
              {t.business.txnsSuffix})
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>{t.business.netBalance}</Text>
            <Text style={styles.metricValue}>
              {formatCurrencyINR(netBalanceValue)}
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>{t.business.transactionCount}</Text>
            <Text style={styles.metricValue}>{totalTxCount}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>{t.business.currentBalance}</Text>
            <Text style={styles.metricValue}>
              {formatCurrencyINR(summary.current_balance)}
            </Text>
          </View>
          {!isDailyScope ? (
            <Text style={styles.noteText}>{t.business.allTimeFootnote}</Text>
          ) : null}
        </View>
      ) : null}

      {isAuthenticated && isBusinessActive && !loading ? (
        <PrimaryButton
          title={error ? t.common.retry : t.business.refreshButton}
          iconName="refresh-outline"
          onPress={() => void loadSummary()}
          variant="secondary"
          style={styles.buttonGap}
        />
      ) : null}

      <PrimaryButton
        title={t.common.backToHome}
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
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  dailyBadge: {
    backgroundColor: COLORS.secondaryLight,
  },
  allTimeBadge: {
    backgroundColor: COLORS.warningLight,
  },
  scopeBadgeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  dailyBadgeText: {
    color: COLORS.secondaryDark,
  },
  allTimeBadgeText: {
    color: COLORS.warning,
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
