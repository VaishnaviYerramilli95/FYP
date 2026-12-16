import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BankLogo,
  ErrorMessage,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import { businessService } from '../../services/api';
import {
  AppScreenProps,
  BusinessSummaryResponse,
  BusinessTransactionItem,
} from '../../types';
import { resolveLocalizedError } from '../../utils/errorHelpers';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';
import { dispatchVoiceCommand } from '../voice/commandDispatcher';
import { matchVoiceIntent } from '../voice/intentMatcher';
import { VoiceNavigationCallbacks } from '../voice/types';
import {
  buildBusinessSummarySpeech,
  formatTimeInIST,
  getIndianLocalDateString,
} from './businessCalculations';

export const BusinessSummaryScreen: React.FC<
  AppScreenProps<'BusinessSummary'>
> = ({ navigation, route }) => {
  const { isAuthenticated, isDemoPreview } = useAuth();
  const {
    accounts,
    activeAccount,
    backendSyncPending,
    selectActiveAccount,
  } = useBankAccounts();
  const { language, setLanguage, t, speak } = useLanguage();
  const [summary, setSummary] = useState<BusinessSummaryResponse | null>(null);
  const [transactions, setTransactions] = useState<BusinessTransactionItem[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [lastSpokenKey, setLastSpokenKey] = useState<string | null>(null);

  const isBusinessActive = activeAccount?.accountType === 'current';
  const targetAccountId =
    activeAccount && (!backendSyncPending || !activeAccount.id.startsWith('acc_'))
      ? activeAccount.id
      : undefined;

  const loadSummary = useCallback(async () => {
    if (!isBusinessActive) {
      setSummary(null);
      setTransactions([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const todayIst = getIndianLocalDateString();
      const data = await businessService.getDailySummary({
        accountId: targetAccountId,
        date: todayIst,
      });
      setSummary(data);

      if (Array.isArray(data.recent_transactions)) {
        setTransactions(data.recent_transactions);
      } else {
        try {
          const txResp = await businessService.getDailyTransactions({
            accountId: targetAccountId,
            date: todayIst,
            limit: 20,
          });
          setTransactions(txResp.transactions);
        } catch {
          setTransactions([]);
        }
      }
    } catch (err) {
      setSummary(null);
      setTransactions([]);
      setError(resolveLocalizedError(err, language, t.business.loadFailedError));
    } finally {
      setLoading(false);
    }
  }, [isBusinessActive, language, t.business.loadFailedError, targetAccountId]);

  useEffect(() => {
    if (isAuthenticated && !isDemoPreview && isBusinessActive) {
      void loadSummary();
    } else {
      setSummary(null);
      setTransactions([]);
      setError(null);
    }
  }, [isAuthenticated, isDemoPreview, isBusinessActive, activeAccount?.id, loadSummary]);

  const isDailyScope = Boolean(
    summary &&
      (summary.period === 'today' ||
        summary.summary_date ||
        summary.date ||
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
  const summaryDateDisplay =
    summary?.date || summary?.summary_date || getIndianLocalDateString();

  const speechText = useMemo(() => {
    if (!summary) {
      return `${t.business.screenTitle}. ${t.business.subtitle}`;
    }
    return buildBusinessSummarySpeech(
      summary,
      language,
      route.params?.metricFocus || 'all'
    );
  }, [language, route.params?.metricFocus, summary, t.business.screenTitle, t.business.subtitle]);

  useEffect(() => {
    if (
      route.params?.autoSpeak &&
      summary &&
      isBusinessActive &&
      isAuthenticated &&
      !isDemoPreview
    ) {
      const triggerKey = `${summary.account_id || activeAccount?.id || ''}:${summaryDateDisplay}:${
        route.params?.metricFocus || 'all'
      }:${incomeValue}:${expenseValue}`;
      if (lastSpokenKey !== triggerKey) {
        setLastSpokenKey(triggerKey);
        void speak(speechText);
      }
    }
  }, [
    activeAccount?.id,
    expenseValue,
    incomeValue,
    isAuthenticated,
    isBusinessActive,
    isDemoPreview,
    lastSpokenKey,
    route.params?.autoSpeak,
    route.params?.metricFocus,
    speak,
    speechText,
    summary,
    summaryDateDisplay,
  ]);

  const voiceCallbacks: VoiceNavigationCallbacks = useMemo(
    () => ({
      onOpenBalance: () => navigation.navigate('Balance'),
      onOpenSendMoney: (params) => navigation.navigate('SendMoney', params),
      onOpenTransactionHistory: () => navigation.navigate('TransactionHistory'),
      onOpenProfile: () => navigation.navigate('Profile'),
      onOpenScanQR: () => navigation.navigate('ScanQR'),
      onOpenBusinessSummary: (params) => {
        if (!isBusinessActive) {
          void speak(t.voice.businessAccountRequiredSpeech);
          navigation.navigate('ManageAccounts');
          return;
        }
        if (summary && isAuthenticated && !isDemoPreview) {
          const text = buildBusinessSummarySpeech(
            summary,
            language,
            params?.metricFocus || 'all'
          );
          setVoiceFeedback(text);
          void speak(text);
        } else {
          void loadSummary();
        }
      },
      onOpenManageAccounts: () => navigation.navigate('ManageAccounts'),
      onOpenTutorial: () => navigation.navigate('Tutorial'),
      onChangeLanguage: (nextLang) => setLanguage(nextLang),
      onSelectAccount: async (criteria) => {
        const matched = accounts.find(
          (acc) =>
            (criteria.accountType && acc.accountType === criteria.accountType) ||
            (criteria.accountName &&
              acc.displayName
                .toLowerCase()
                .includes(criteria.accountName.toLowerCase()))
        );
        if (matched) {
          await selectActiveAccount(matched.id);
          return true;
        }
        return false;
      },
      onShowHelp: (initialQuestion) =>
        navigation.navigate('Help', initialQuestion ? { initialQuestion } : undefined),
      onOpenHome: () => navigation.navigate('Home'),
    }),
    [
      accounts,
      isAuthenticated,
      isBusinessActive,
      isDemoPreview,
      language,
      loadSummary,
      navigation,
      selectActiveAccount,
      setLanguage,
      speak,
      summary,
      t.voice.businessAccountRequiredSpeech,
    ]
  );

  const getLocalizedStatus = (txStatus: string): string => {
    const normalized = txStatus.toLowerCase();
    if (normalized === 'completed' || normalized === 'success') {
      return t.history.statusCompleted;
    }
    if (normalized === 'recorded') return t.history.statusRecorded;
    if (normalized === 'pending') return t.history.statusPending;
    if (normalized === 'failed') return t.history.statusFailed;
    return txStatus;
  };

  const netNumeric = Number.parseFloat(netBalanceValue || '0');

  return (
    <ScreenContainer>
      <View style={styles.headerCard}>
        <Ionicons name="storefront-outline" size={40} color={COLORS.primary} />
        <Text style={styles.title}>{t.business.screenTitle}</Text>
        <Text style={styles.subtitle}>{t.business.subtitle}</Text>
        {activeAccount ? (
          <View style={styles.accountPill}>
            <BankLogo
              bankId={activeAccount.bankId}
              bankName={activeAccount.bankName || activeAccount.displayName}
              size={22}
            />
            <Text style={styles.accountPillText}>
              {activeAccount.bankName || activeAccount.displayName} • {activeAccount.maskedAccountNumber}
            </Text>
          </View>
        ) : null}
      </View>

      {!isBusinessActive ? (
        <View style={styles.restrictedCard}>
          <Ionicons name="lock-closed-outline" size={36} color={COLORS.warning} />
          <Text style={styles.restrictedTitle}>
            {t.business.accessRestrictedTitle}
          </Text>
          <ErrorMessage variant="warning" message={t.business.notBusinessNotice} />
          <Text style={styles.restrictedHint}>{t.business.switchBusinessHint}</Text>
          <PrimaryButton
            title={t.business.openManageAccountsBtn}
            iconName="card-outline"
            onPress={() => navigation.navigate('ManageAccounts')}
            variant="primary"
            style={styles.buttonGap}
          />
          <PrimaryButton
            title={t.common.backToHome}
            iconName="home-outline"
            onPress={() => navigation.navigate('Home')}
            variant="outline"
          />
        </View>
      ) : (
        <>
          <VoiceActionButton
            mode="speak"
            label={t.business.readSummaryAloud}
            textToSpeak={speechText}
            style={styles.buttonGap}
          />

          <VoiceActionButton
            mode="listen"
            label={t.business.askVoiceButton}
            speakReadback={false}
            onTranscript={(transcript) => {
              const matched = matchVoiceIntent(transcript);
              void dispatchVoiceCommand(matched, {
                language,
                callbacks: voiceCallbacks,
                speak,
                onStatus: setVoiceFeedback,
                onError: setError,
              });
            }}
            onRecognitionError={(msg) => setError(msg)}
            style={styles.buttonGap}
          />

          <Text style={styles.voiceHint}>{t.business.askVoiceHint}</Text>

          {voiceFeedback ? (
            <ErrorMessage variant="success" message={voiceFeedback} />
          ) : null}

          {isDemoPreview || !isAuthenticated ? (
            <ErrorMessage variant="warning" message={t.business.demoNotice} />
          ) : null}

          <ErrorMessage message={error} variant="error" />

          {loading ? <LoadingIndicator message={t.common.loading} /> : null}

          {summary ? (
            <>
              <View style={styles.metricsContainer}>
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
                      ? `${t.business.scopeBadgeDaily} (${summaryDateDisplay})`
                      : t.business.scopeBadge}
                  </Text>
                </View>

                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, styles.incomeCard]}>
                    <Ionicons
                      name="arrow-down-circle-outline"
                      size={24}
                      color={COLORS.secondaryDark}
                    />
                    <Text style={styles.kpiLabel}>
                      {isDailyScope ? t.business.dailyIncome : t.business.allTimeIncome}
                    </Text>
                    <Text style={[styles.kpiValue, styles.incomeText]}>
                      {formatCurrencyINR(incomeValue)}
                    </Text>
                    <Text style={styles.kpiCount}>
                      {summary.income_transactions} {t.business.txnsSuffix}
                    </Text>
                  </View>

                  <View style={[styles.kpiCard, styles.expenseCard]}>
                    <Ionicons
                      name="arrow-up-circle-outline"
                      size={24}
                      color={COLORS.error}
                    />
                    <Text style={styles.kpiLabel}>
                      {isDailyScope
                        ? t.business.dailyExpenses
                        : t.business.allTimeExpenses}
                    </Text>
                    <Text style={[styles.kpiValue, styles.expenseText]}>
                      {formatCurrencyINR(expenseValue)}
                    </Text>
                    <Text style={styles.kpiCount}>
                      {summary.expense_transactions} {t.business.txnsSuffix}
                    </Text>
                  </View>
                </View>

                <View style={styles.kpiGrid}>
                  <View style={styles.kpiCard}>
                    <Ionicons
                      name="trending-up-outline"
                      size={24}
                      color={netNumeric < 0 ? COLORS.error : COLORS.primaryDark}
                    />
                    <Text style={styles.kpiLabel}>{t.business.netBalance}</Text>
                    <Text
                      style={[
                        styles.kpiValue,
                        netNumeric < 0 ? styles.expenseText : styles.primaryValueText,
                      ]}
                    >
                      {formatCurrencyINR(netBalanceValue)}
                    </Text>
                  </View>

                  <View style={styles.kpiCard}>
                    <Ionicons
                      name="receipt-outline"
                      size={24}
                      color={COLORS.primaryDark}
                    />
                    <Text style={styles.kpiLabel}>{t.business.transactionCount}</Text>
                    <Text style={[styles.kpiValue, styles.primaryValueText]}>
                      {totalTxCount}
                    </Text>
                  </View>
                </View>

                <Text style={styles.noteText}>{t.business.failedExcludedNote}</Text>
                {!isDailyScope ? (
                  <Text style={styles.noteText}>{t.business.allTimeFootnote}</Text>
                ) : null}
              </View>

              <View style={styles.transactionsCard}>
                <Text style={styles.sectionTitle}>
                  {t.business.recentTransactionsTitle}
                </Text>

                {transactions.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Ionicons
                      name="document-text-outline"
                      size={32}
                      color={COLORS.textSecondary}
                    />
                    <Text style={styles.emptyText}>
                      {t.business.emptyTransactions}
                    </Text>
                  </View>
                ) : (
                  transactions.map((tx) => {
                    const isIncoming = tx.direction === 'incoming';
                    const isFailed =
                      tx.status.toLowerCase() === 'failed' ||
                      tx.status.toLowerCase() === 'cancelled';
                    return (
                      <TouchableOpacity
                        key={tx.transaction_id}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        onPress={() =>
                          void speak(
                            `${
                              isIncoming
                                ? t.business.incomeBadge
                                : t.business.expenseBadge
                            }: ${formatCurrencyINR(tx.amount)}. ${
                              tx.description ||
                              t.business.missingDescriptionFallback
                            }. ${t.history.statusLabel}: ${getLocalizedStatus(
                              tx.status
                            )}.`
                          )
                        }
                        style={styles.txItem}
                      >
                        <View style={styles.txTopRow}>
                          <Text
                            style={[
                              styles.txAmount,
                              isFailed
                                ? styles.failedText
                                : isIncoming
                                  ? styles.incomeText
                                  : styles.expenseText,
                            ]}
                          >
                            {isIncoming ? '+ ' : '- '}
                            {formatCurrencyINR(tx.amount)}
                          </Text>
                          <View
                            style={[
                              styles.txBadge,
                              isIncoming ? styles.dailyBadge : styles.expenseBadgeBg,
                            ]}
                          >
                            <Text
                              style={[
                                styles.txBadgeText,
                                isIncoming
                                  ? styles.dailyBadgeText
                                  : styles.expenseText,
                              ]}
                            >
                              {isIncoming
                                ? t.business.incomeBadge
                                : t.business.expenseBadge}{' '}
                              • {getLocalizedStatus(tx.status)}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.txDesc}>
                          {tx.description || t.business.missingDescriptionFallback}
                        </Text>
                        <Text style={styles.txMeta}>
                          {isIncoming
                            ? `${t.history.fromLabel}: ${tx.sender_name || t.qr.notAvailableValue}`
                            : `${t.history.toLabel}: ${tx.receiver_name || tx.receiver_upi_id || t.qr.notAvailableValue}`}
                        </Text>
                        <Text style={styles.txMeta}>
                          {t.business.transactionIdLabel}: {tx.transaction_id} •{' '}
                          {t.business.typeLabel}: {tx.transaction_type}
                        </Text>
                        <Text style={styles.txMeta}>
                          {t.business.timeLabel}: {formatTimeInIST(tx.created_at)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            </>
          ) : null}

          {isAuthenticated && !isDemoPreview && !loading ? (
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
        </>
      )}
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
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  accountPillText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  restrictedCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.warning,
    alignItems: 'center',
  },
  restrictedTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.textPrimary,
    marginVertical: SPACING.xs,
    textAlign: 'center',
  },
  restrictedHint: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  voiceHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  metricsContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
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
    marginBottom: SPACING.md,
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
  kpiGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  incomeCard: {
    backgroundColor: COLORS.secondaryLight,
    borderColor: COLORS.secondary,
  },
  expenseCard: {
    backgroundColor: COLORS.errorLight,
    borderColor: COLORS.error,
  },
  kpiLabel: {
    ...TYPOGRAPHY.caption,
    marginTop: SPACING.xs,
  },
  kpiValue: {
    ...TYPOGRAPHY.heading,
    fontSize: 20,
    marginTop: 2,
  },
  kpiCount: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  primaryValueText: {
    color: COLORS.primaryDark,
  },
  incomeText: {
    color: COLORS.secondaryDark,
  },
  expenseText: {
    color: COLORS.error,
  },
  failedText: {
    color: COLORS.textSecondary,
    textDecorationLine: 'line-through',
  },
  balanceStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: SPACING.xs,
  },
  balanceLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  balanceValue: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
  },
  noteText: {
    ...TYPOGRAPHY.caption,
    marginTop: SPACING.xs,
  },
  transactionsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subheading,
    marginBottom: SPACING.sm,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    gap: SPACING.xs,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  txItem: {
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  txTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginBottom: 4,
  },
  txAmount: {
    ...TYPOGRAPHY.subheading,
  },
  txBadge: {
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  expenseBadgeBg: {
    backgroundColor: COLORS.errorLight,
  },
  txBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  txDesc: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  txMeta: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
