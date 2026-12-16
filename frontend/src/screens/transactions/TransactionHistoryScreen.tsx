import React, { useCallback, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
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
import { transactionService } from '../../services/api';
import {
  formatAmountForSpeech,
  formatPhoneNumberForSpeech,
  formatUpiHandleForSpeech,
} from '../../services/speech';
import { AppScreenProps, TransactionItem } from '../../types';
import { resolveLocalizedError } from '../../utils/errorHelpers';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR, formatDateTime } from '../../utils/validation';

export const TransactionHistoryScreen: React.FC<
  AppScreenProps<'TransactionHistory'>
> = ({ navigation }) => {
  const { isAuthenticated, isDemoPreview, profile, session } = useAuth();
  const { activeAccount, backendSyncPending } = useBankAccounts();
  const { language, t } = useLanguage();
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

  const currentUserPhone = profile?.phone || session?.phone || '';

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const targetAccountId =
        activeAccount &&
        (!backendSyncPending || !activeAccount.id.startsWith('acc_'))
          ? activeAccount.id
          : undefined;
      const response = await transactionService.getHistory(0, 20, targetAccountId);
      setItems(response.transactions);
    } catch (err) {
      setError(resolveLocalizedError(err, language, t.history.loadFailedError));
    } finally {
      setLoading(false);
    }
  }, [activeAccount, backendSyncPending, language, t.history.loadFailedError]);

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated && !isDemoPreview) {
        void fetchHistory();
      }
    }, [isAuthenticated, isDemoPreview, fetchHistory])
  );

  const getLocalizedStatus = (status: string): string => {
    const normalized = status.toLowerCase();
    if (normalized === 'completed') return t.history.statusCompleted;
    if (normalized === 'recorded') return t.history.statusRecorded;
    if (normalized === 'pending') return t.history.statusPending;
    if (normalized === 'failed') return t.history.statusFailed;
    return status;
  };

  const formatRecipientDisplay = (tx: TransactionItem): string => {
    const name = (tx.receiver_name || '').trim();
    const handle = (tx.receiver_upi_id || tx.receiver_phone || '').trim();
    if (name && handle && name.toLowerCase() !== handle.toLowerCase()) {
      return `${name} (${handle})`;
    }
    return name || handle || t.qr.notAvailableValue;
  };

  const getAssociatedAccount = (tx: TransactionItem, isOutgoing: boolean) => {
    const bankName = isOutgoing
      ? tx.sender_bank_name ||
        tx.sender_account_name ||
        activeAccount?.bankName ||
        activeAccount?.displayName ||
        t.common.appName
      : tx.receiver_bank_name ||
        tx.receiver_account_name ||
        activeAccount?.bankName ||
        activeAccount?.displayName ||
        t.common.appName;
    const bankId = isOutgoing
      ? tx.sender_bank_id || activeAccount?.bankId
      : tx.receiver_bank_id || activeAccount?.bankId;
    return { bankName, bankId };
  };

  const formatSpokenPhoneOrName = (rawText: string): string => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      return '';
    }
    if (/^0?\d{10}$/.test(trimmed)) {
      return formatPhoneNumberForSpeech(trimmed, language);
    }
    return trimmed;
  };

  const buildSummarySpeech = (tx: TransactionItem): string => {
    const isOutgoing =
      tx.direction === 'outgoing' ||
      (Boolean(currentUserPhone) && tx.sender_phone === currentUserPhone);
    let counterparty = '';
    if (isOutgoing) {
      const name = (tx.receiver_name || '').trim();
      const upi = (tx.receiver_upi_id || '').trim();
      const phone = (tx.receiver_phone || '').trim();
      if (upi) {
        const spokenUpi = formatUpiHandleForSpeech(upi, language);
        counterparty =
          name && name.toLowerCase() !== upi.toLowerCase()
            ? `${t.history.toLabel} ${formatSpokenPhoneOrName(name)} (${spokenUpi})`
            : `${t.history.toLabel} ${spokenUpi}`;
      } else if (phone) {
        const spokenPhone = formatPhoneNumberForSpeech(phone, language);
        counterparty =
          name && name.replace(/\D/g, '') !== phone.replace(/\D/g, '')
            ? `${t.history.toLabel} ${formatSpokenPhoneOrName(name)}, ${spokenPhone}`
            : `${t.history.toLabel} ${spokenPhone}`;
      } else {
        counterparty = `${t.history.toLabel} ${formatSpokenPhoneOrName(name) || t.qr.notAvailableValue}`;
      }
    } else {
      const senderName = (tx.sender_name || '').trim();
      const senderPhone = (tx.sender_phone || '').trim();
      if (senderName && senderName.replace(/\D/g, '') !== senderPhone.replace(/\D/g, '')) {
        counterparty = senderPhone
          ? `${t.history.fromLabel} ${formatSpokenPhoneOrName(senderName)}, ${formatPhoneNumberForSpeech(senderPhone, language)}`
          : `${t.history.fromLabel} ${formatSpokenPhoneOrName(senderName)}`;
      } else if (senderPhone) {
        counterparty = `${t.history.fromLabel} ${formatPhoneNumberForSpeech(senderPhone, language)}`;
      } else {
        counterparty = `${t.history.fromLabel} ${formatSpokenPhoneOrName(senderName) || t.qr.notAvailableValue}`;
      }
    }
    const amountSpeech = formatAmountForSpeech(tx.amount, language);
    const dateSpeech = formatDateTime(tx.created_at);
    const statusText = getLocalizedStatus(tx.status);
    const noteSpeech = tx.description ? `${t.history.noteLabel}: ${tx.description}.` : '';
    return `${counterparty}. ${amountSpeech}. ${t.history.dateLabel}: ${dateSpeech}. ${t.history.statusLabel}: ${statusText}. ${noteSpeech}`;
  };

  return (
    <ScreenContainer>
      <Text style={styles.title}>{t.history.screenTitle}</Text>
      <Text style={styles.hint}>{t.history.tapToInspectHint}</Text>

      <VoiceActionButton
        mode="speak"
        label={t.common.listenInstructions}
        textToSpeak={t.history.tapToInspectHint}
        style={styles.voiceGap}
      />

      {isDemoPreview || !isAuthenticated ? (
        <ErrorMessage variant="warning" message={t.history.demoNotice} />
      ) : null}

      <ErrorMessage message={error} variant="error" />
      {loading ? <LoadingIndicator message={t.common.loading} /> : null}

      {!loading && isAuthenticated && items.length === 0 && !error ? (
        <View style={styles.emptyCard}>
          <Ionicons
            name="receipt-outline"
            size={36}
            color={COLORS.textSecondary}
          />
          <Text style={styles.emptyText}>{t.history.emptyState}</Text>
        </View>
      ) : null}

      {items.map((tx) => {
        const isOutgoing =
          tx.direction === 'outgoing' ||
          (tx.direction !== 'incoming' &&
            Boolean(currentUserPhone) &&
            tx.sender_phone === currentUserPhone);
        const isIncoming =
          tx.direction === 'incoming' ||
          (!isOutgoing &&
            Boolean(currentUserPhone) &&
            tx.receiver_phone === currentUserPhone);
        const associated = getAssociatedAccount(tx, isOutgoing);

        const directionLabel = isOutgoing
          ? t.history.sentBadge
          : isIncoming
            ? t.history.receivedBadge
            : tx.transaction_type.toUpperCase();
        const amountPrefix = isOutgoing ? '- ' : isIncoming ? '+ ' : '';

        return (
          <TouchableOpacity
            key={tx.transaction_id}
            activeOpacity={0.85}
            onPress={() => setSelectedTx(tx)}
            accessibilityRole="button"
            style={styles.txCard}
          >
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
                  {directionLabel} • {getLocalizedStatus(tx.status)}
                </Text>
              </View>
            </View>

            <Text style={styles.txMeta}>
              {t.history.fromLabel}:{' '}
              {tx.sender_name || tx.sender_phone || t.qr.notAvailableValue}
            </Text>
            <Text style={styles.txMeta}>
              {t.history.toLabel}: {formatRecipientDisplay(tx)}
            </Text>
            <View style={styles.txBankRow}>
              <BankLogo
                bankId={associated.bankId}
                bankName={associated.bankName}
                size={22}
              />
              <Text style={styles.txBankText}>{associated.bankName}</Text>
            </View>
            {tx.description ? (
              <Text style={styles.txMeta}>
                {t.history.noteLabel}: {tx.description}
              </Text>
            ) : null}
            <Text style={styles.txDate}>{formatDateTime(tx.created_at)}</Text>
          </TouchableOpacity>
        );
      })}

      {isAuthenticated && !loading ? (
        <PrimaryButton
          title={error ? t.common.retry : t.history.refreshButton}
          iconName="refresh-outline"
          onPress={() => void fetchHistory()}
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

      <Modal visible={Boolean(selectedTx)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedTx ? (() => {
              const selectedOutgoing =
                selectedTx.direction === 'outgoing' ||
                (selectedTx.direction !== 'incoming' &&
                  Boolean(currentUserPhone) &&
                  selectedTx.sender_phone === currentUserPhone);
              const selectedBank = getAssociatedAccount(
                selectedTx,
                selectedOutgoing
              );
              return (
                <>
                  <Text style={styles.modalTitle}>{t.history.detailTitle}</Text>
                  <Text style={styles.detailAmount}>
                    {formatCurrencyINR(selectedTx.amount)}
                  </Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.history.fromLabel}</Text>
                    <Text style={styles.detailValue}>
                      {selectedTx.sender_name ||
                        selectedTx.sender_phone ||
                        t.qr.notAvailableValue}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.history.toLabel}</Text>
                    <Text style={styles.detailValue}>
                      {formatRecipientDisplay(selectedTx)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>
                      {t.accounts.detailsBankLabel}
                    </Text>
                    <View style={styles.txBankRow}>
                      <BankLogo
                        bankId={selectedBank.bankId}
                        bankName={selectedBank.bankName}
                        size={24}
                      />
                      <Text style={styles.detailValue}>
                        {selectedBank.bankName}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.history.dateLabel}</Text>
                    <Text style={styles.detailValue}>
                      {formatDateTime(selectedTx.created_at)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.history.statusLabel}</Text>
                    <Text style={styles.detailValue}>
                      {getLocalizedStatus(selectedTx.status)}
                    </Text>
                  </View>
                  {selectedTx.description ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{t.history.noteLabel}</Text>
                      <Text style={styles.detailValue}>
                        {selectedTx.description}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>
                      {t.history.referenceLabel}
                    </Text>
                    <Text style={styles.detailValue}>
                      {selectedTx.transaction_id}
                    </Text>
                  </View>

                  <VoiceActionButton
                    mode="speak"
                    label={t.history.speakSummaryButton}
                    textToSpeak={buildSummarySpeech(selectedTx)}
                    style={styles.modalVoiceBtn}
                  />

                  <PrimaryButton
                    title={t.history.closeDetailButton}
                    onPress={() => setSelectedTx(null)}
                    variant="outline"
                  />
                </>
              );
            })() : null}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: 4,
  },
  hint: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.sm,
  },
  voiceGap: {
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
  txBankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  txBankText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  txDate: {
    ...TYPOGRAPHY.caption,
    marginTop: 4,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
  },
  modalTitle: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  detailAmount: {
    ...TYPOGRAPHY.title,
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  detailRow: {
    paddingVertical: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailLabel: {
    ...TYPOGRAPHY.caption,
  },
  detailValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  modalVoiceBtn: {
    marginVertical: SPACING.md,
  },
});
