import React, { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BankLogo,
  BankPickerModal,
  ErrorMessage,
  InputField,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { IndianBankDefinition } from '../../constants/banks';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  parseSpokenNameOrText,
  parseSpokenUpiId,
} from '../../features/voice/fieldParsers';
import { AccountType, ApiError, AppScreenProps, BankAccount } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  buildAccountNumberVoiceConfirmation,
  normalizeDigits,
  validateUpiId,
} from '../../utils/validation';

export const ManageAccountsScreen: React.FC<
  AppScreenProps<'ManageAccounts'>
> = ({ navigation }) => {
  const { session } = useAuth();
  const {
    accounts,
    activeAccount,
    ownerScopeKey,
    addAccount,
    selectActiveAccount,
    removeAccount,
  } = useBankAccounts();
  const { language, t, speak } = useLanguage();

  const [selectedBank, setSelectedBank] = useState<IndianBankDefinition | null>(
    null
  );
  const [customBankName, setCustomBankName] = useState('');
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [accountHolderName, setAccountHolderName] = useState(
    session?.fullName || ''
  );
  const [accountType, setAccountType] = useState<AccountType>('savings');
  const [rawAccNumber, setRawAccNumber] = useState('');
  const [upiId, setUpiId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [accountPendingRemoval, setAccountPendingRemoval] =
    useState<BankAccount | null>(null);
  const [selectedDetailsAccount, setSelectedDetailsAccount] =
    useState<BankAccount | null>(null);
  const lastSpokenAccDigitsRef = useRef<string>('');

  const speakAccountLastFour = (raw: string) => {
    const digits = normalizeDigits(raw);
    if (digits.length < 4 || lastSpokenAccDigitsRef.current === digits) {
      return;
    }
    const msg = buildAccountNumberVoiceConfirmation(digits, language);
    if (msg) {
      lastSpokenAccDigitsRef.current = digits;
      void speak(msg);
    }
  };

  const handleAddAccount = async () => {
    if (submitting) {
      return;
    }
    setFormError(null);
    const resolvedBankName = selectedBank
      ? selectedBank.id === 'other'
        ? customBankName.trim()
        : selectedBank.name
      : '';
    if (!resolvedBankName) {
      setFormError(t.accounts.bankNameRequired);
      return;
    }
    const resolvedHolder =
      accountHolderName.trim() || session?.fullName || '';
    if (!resolvedHolder) {
      setFormError(t.accounts.accountHolderRequired);
      return;
    }
    const digits = normalizeDigits(rawAccNumber);
    if (digits.length < 4) {
      setFormError(t.validation.simulatedAccRequired);
      return;
    }
    if (upiId.trim()) {
      const upiErr = validateUpiId(upiId.trim(), t.validation);
      if (upiErr) {
        setFormError(upiErr);
        return;
      }
    }

    setSubmitting(true);
    try {
      await addAccount({
        displayName: resolvedBankName,
        bankId: selectedBank?.id || 'other',
        bankName: resolvedBankName,
        accountHolderName: resolvedHolder,
        accountType,
        rawAccountNumber: digits,
        upiId: upiId.trim() || undefined,
      });

      setSelectedBank(null);
      setCustomBankName('');
      setAccountHolderName(session?.fullName || '');
      setRawAccNumber('');
      setUpiId('');
      setAccountType('savings');
    } catch (err) {
      const apiErr = err as ApiError;
      setFormError(apiErr.message || t.common.unexpectedError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectAccount = async (accountId: string) => {
    setFormError(null);
    try {
      await selectActiveAccount(accountId);
    } catch (err) {
      const apiErr = err as ApiError;
      setFormError(apiErr.message || t.common.unexpectedError);
    }
  };

  const confirmRemove = async () => {
    if (!accountPendingRemoval) {
      return;
    }
    setFormError(null);
    try {
      await removeAccount(accountPendingRemoval.id);
      setAccountPendingRemoval(null);
    } catch (err) {
      const apiErr = err as ApiError;
      setFormError(apiErr.message || t.common.unexpectedError);
      setAccountPendingRemoval(null);
    }
  };

  const activeSummaryText = activeAccount
    ? `${t.accounts.voiceSummaryPrefix} ${
        activeAccount.bankName || activeAccount.displayName
      }, ${
        activeAccount.accountType === 'current'
          ? t.common.business
          : t.common.personal
      }, ${activeAccount.maskedAccountNumber}.`
    : t.accounts.emptyList;

  return (
    <ScreenContainer>
      <Text style={styles.title}>{t.accounts.screenTitle}</Text>
      <Text style={styles.subtitle}>{t.accounts.subtitle}</Text>

      {ownerScopeKey ? (
        <View style={styles.scopePill}>
          <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.primaryDark} />
          <Text style={styles.scopePillText}>{t.accounts.ownerIsolatedNotice}</Text>
        </View>
      ) : null}

      <VoiceActionButton
        mode="speak"
        label={t.accounts.readAccountsAloud}
        textToSpeak={activeSummaryText}
        style={styles.voiceGap}
      />

      {accounts.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{t.accounts.emptyList}</Text>
        </View>
      ) : (
        accounts.map((acc) => {
          const isActive = activeAccount?.id === acc.id;
          return (
            <View
              key={acc.id}
              style={[
                styles.accountCard,
                isActive ? styles.accountCardActive : null,
              ]}
            >
              <View style={styles.accountHeader}>
                <View style={styles.accountLogoWrap}>
                  <BankLogo
                    bankId={acc.bankId}
                    bankName={acc.bankName || acc.displayName}
                    size={42}
                  />
                </View>
                <View style={styles.accountTitleBlock}>
                  <Text style={styles.accountName}>
                    {acc.bankName || acc.displayName}
                  </Text>
                  <Text style={styles.accountMask}>
                    {acc.maskedAccountNumber}
                    {acc.upiId ? ` • ${acc.upiId}` : ''}
                  </Text>
                  {acc.accountHolderName ? (
                    <Text style={styles.accountHolderText}>
                      {acc.accountHolderName}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.badgeColumn}>
                  <View
                    style={[
                      styles.typeBadge,
                      acc.accountType === 'current'
                        ? styles.businessBadge
                        : styles.personalBadge,
                    ]}
                  >
                    <Text style={styles.typeBadgeText}>
                      {acc.accountType === 'current'
                        ? t.common.business
                        : t.common.personal}
                    </Text>
                  </View>
                  {isActive ? (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>
                        {t.accounts.activeBadge}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={styles.cardActions}>
                {!isActive ? (
                  <PrimaryButton
                    title={t.accounts.selectButton}
                    iconName="checkmark-circle-outline"
                    onPress={() => void handleSelectAccount(acc.id)}
                    variant="secondary"
                    style={styles.actionBtn}
                  />
                ) : null}
                <PrimaryButton
                  title={t.accounts.detailsButton}
                  iconName="information-circle-outline"
                  onPress={() => setSelectedDetailsAccount(acc)}
                  variant="outline"
                  style={styles.actionBtn}
                />
                <PrimaryButton
                  title={t.accounts.removeButton}
                  iconName="trash-outline"
                  onPress={() => setAccountPendingRemoval(acc)}
                  variant="danger"
                  style={styles.actionBtn}
                />
              </View>
            </View>
          );
        })
      )}

      <View style={styles.addCard}>
        <Text style={styles.addTitle}>{t.accounts.addAccountTitle}</Text>
        <ErrorMessage message={formError} variant="error" />

        <Text style={styles.typeLabel}>{t.accounts.selectBankLabel}</Text>
        <TouchableOpacity
          onPress={() => setShowBankPicker(true)}
          disabled={submitting}
          accessibilityRole="button"
          style={styles.bankSelector}
        >
          {selectedBank ? (
            <View style={styles.bankSelectorRow}>
              <BankLogo
                bankId={selectedBank.id}
                bankName={selectedBank.name}
                size={34}
              />
              <Text style={styles.bankSelectorValue}>{selectedBank.name}</Text>
            </View>
          ) : (
            <View style={styles.bankSelectorRow}>
              <Ionicons name="business-outline" size={22} color={COLORS.primary} />
              <Text style={styles.bankSelectorPlaceholder}>
                {t.accounts.selectBankPlaceholder}
              </Text>
            </View>
          )}
          <Ionicons name="chevron-down" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        {selectedBank?.id === 'other' ? (
          <InputField
            label={t.accounts.customBankNameLabel}
            placeholder={t.accounts.customBankNamePlaceholder}
            value={customBankName}
            onChangeText={setCustomBankName}
            leftIcon="business-outline"
            editable={!submitting}
          />
        ) : null}

        <InputField
          label={t.accounts.accountHolderLabel}
          placeholder={t.accounts.accountHolderPlaceholder}
          value={accountHolderName}
          onChangeText={setAccountHolderName}
          leftIcon="person-outline"
          editable={!submitting}
          speakOnBlur
          enableVoiceInput
          voiceParser={(transcript) => {
            const parsed = parseSpokenNameOrText(transcript);
            return parsed
              ? { value: parsed }
              : { error: t.accounts.accountHolderRequired };
          }}
          onVoiceValue={setAccountHolderName}
        />

        <Text style={styles.typeLabel}>{t.auth.accountTypeLabel}</Text>
        <View style={styles.typeRow}>
          <TouchableOpacity
            onPress={() => setAccountType('savings')}
            accessibilityRole="button"
            style={[
              styles.typeOption,
              accountType === 'savings' ? styles.typeOptionActive : null,
            ]}
          >
            <Text
              style={[
                styles.typeOptionText,
                accountType === 'savings' ? styles.typeOptionTextActive : null,
              ]}
            >
              {t.common.personal}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setAccountType('current')}
            accessibilityRole="button"
            style={[
              styles.typeOption,
              accountType === 'current' ? styles.typeOptionActive : null,
            ]}
          >
            <Text
              style={[
                styles.typeOptionText,
                accountType === 'current' ? styles.typeOptionTextActive : null,
              ]}
            >
              {t.common.business}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.openingHintText}>
          {accountType === 'current'
            ? t.accounts.currentOpeningHint
            : t.accounts.savingsOpeningHint}
        </Text>

        <InputField
          label={t.auth.simulatedAccNumberLabel}
          placeholder={t.auth.simulatedAccNumberPlaceholder}
          value={rawAccNumber}
          onChangeText={(text) => {
            const digits = normalizeDigits(text).slice(0, 12);
            setRawAccNumber(digits);
            if (digits.length < 4) {
              lastSpokenAccDigitsRef.current = '';
            }
          }}
          onBlur={() => speakAccountLastFour(rawAccNumber)}
          keyboardType="number-pad"
          maxLength={12}
          leftIcon="card-outline"
          editable={!submitting}
        />

        {normalizeDigits(rawAccNumber).length >= 4 ? (
          <VoiceActionButton
            mode="speak"
            compact
            label={t.auth.speakLastFourBtn}
            textToSpeak={buildAccountNumberVoiceConfirmation(
              rawAccNumber,
              language
            )}
            style={styles.buttonGap}
          />
        ) : null}

        <InputField
          label={t.auth.mockUpiLabel}
          placeholder={t.auth.mockUpiPlaceholder}
          value={upiId}
          onChangeText={setUpiId}
          autoCapitalize="none"
          leftIcon="at-outline"
          editable={!submitting}
          enableVoiceInput
          voiceParser={(transcript) => {
            const parsed = parseSpokenUpiId(transcript);
            return parsed ? { value: parsed } : { error: t.validation.invalidUpi };
          }}
          onVoiceValue={setUpiId}
        />

        <PrimaryButton
          title={t.accounts.addAccountButton}
          iconName="add-circle-outline"
          onPress={() => void handleAddAccount()}
          variant="primary"
          loading={submitting}
          style={styles.buttonGap}
        />
      </View>

      <PrimaryButton
        title={t.common.backToHome}
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="outline"
      />

      <Modal
        visible={Boolean(selectedDetailsAccount)}
        transparent
        animationType="fade"
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedDetailsAccount ? (
              <BankLogo
                bankId={selectedDetailsAccount.bankId}
                bankName={
                  selectedDetailsAccount.bankName ||
                  selectedDetailsAccount.displayName
                }
                size={52}
              />
            ) : (
              <Ionicons name="card-outline" size={44} color={COLORS.primary} />
            )}
            <Text style={styles.modalTitle}>{t.accounts.detailsModalTitle}</Text>
            {selectedDetailsAccount ? (
              <View style={styles.detailsList}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t.accounts.detailsBankLabel}</Text>
                  <Text style={styles.detailValue}>
                    {selectedDetailsAccount.bankName ||
                      selectedDetailsAccount.displayName}
                  </Text>
                </View>
                {selectedDetailsAccount.accountHolderName ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>
                      {t.accounts.detailsHolderLabel}
                    </Text>
                    <Text style={styles.detailValue}>
                      {selectedDetailsAccount.accountHolderName}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t.accounts.detailsTypeLabel}</Text>
                  <Text style={styles.detailValue}>
                    {selectedDetailsAccount.accountType === 'current'
                      ? t.common.business
                      : t.common.personal}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t.accounts.detailsNumberLabel}</Text>
                  <Text style={styles.detailValue}>{selectedDetailsAccount.maskedAccountNumber}</Text>
                </View>
                {selectedDetailsAccount.upiId ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.accounts.detailsUpiLabel}</Text>
                    <Text style={styles.detailValue}>{selectedDetailsAccount.upiId}</Text>
                  </View>
                ) : null}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t.accounts.detailsStatusLabel}</Text>
                  <Text style={styles.detailValue}>
                    {activeAccount?.id === selectedDetailsAccount.id
                      ? t.accounts.activeBadge
                      : t.accounts.ownerIsolatedNotice}
                  </Text>
                </View>
              </View>
            ) : null}
            <PrimaryButton
              title={t.history.closeDetailButton}
              onPress={() => setSelectedDetailsAccount(null)}
              variant="primary"
              style={styles.closeModalBtn}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(accountPendingRemoval)}
        transparent
        animationType="fade"
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Ionicons name="warning-outline" size={44} color={COLORS.error} />
            <Text style={styles.modalTitle}>{t.accounts.confirmRemoveTitle}</Text>
            <Text style={styles.modalBody}>
              {t.accounts.confirmRemoveMessage}{' '}
              {accountPendingRemoval
                ? `(${accountPendingRemoval.displayName} ${accountPendingRemoval.maskedAccountNumber})`
                : ''}
            </Text>
            <View style={styles.modalActions}>
              <PrimaryButton
                title={t.common.cancel}
                onPress={() => setAccountPendingRemoval(null)}
                variant="outline"
                style={styles.modalBtn}
              />
              <PrimaryButton
                title={t.common.confirm}
                onPress={() => void confirmRemove()}
                variant="danger"
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
      <BankPickerModal
        visible={showBankPicker}
        selectedBankId={selectedBank?.id}
        onSelect={(bank) => {
          setSelectedBank(bank);
          setFormError(null);
          if (bank.id !== 'other') {
            setCustomBankName('');
          }
        }}
        onClose={() => setShowBankPicker(false)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: 4,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  scopePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    marginBottom: SPACING.md,
  },
  scopePillText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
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
    textAlign: 'center',
  },
  accountCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  accountCardActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryLight,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  accountLogoWrap: {
    marginRight: SPACING.sm,
    paddingTop: 2,
  },
  accountTitleBlock: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  accountName: {
    ...TYPOGRAPHY.subheading,
  },
  accountMask: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  accountHolderText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  accountBalanceText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontWeight: '700',
    marginTop: 4,
  },
  badgeColumn: {
    alignItems: 'flex-end',
    gap: 4,
  },
  typeBadge: {
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  personalBadge: {
    backgroundColor: COLORS.primaryLight,
  },
  businessBadge: {
    backgroundColor: COLORS.warningLight,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  activeBadge: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  actionBtn: {
    flexGrow: 1,
    minWidth: 96,
    minHeight: 48,
    paddingHorizontal: SPACING.sm,
  },
  addCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  addTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  typeLabel: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.xs,
  },
  typeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  openingHintText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  bankSelector: {
    minHeight: 56,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  bankSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  bankSelectorValue: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.textPrimary,
    flex: 1,
  },
  bankSelectorPlaceholder: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    flex: 1,
  },
  typeOption: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  typeOptionActive: {
    backgroundColor: COLORS.primary,
  },
  typeOptionText: {
    ...TYPOGRAPHY.subheading,
    fontSize: 15,
    color: COLORS.primary,
  },
  typeOptionTextActive: {
    color: COLORS.textOnPrimary,
  },
  buttonGap: {
    marginBottom: SPACING.md,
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
    alignItems: 'center',
  },
  modalTitle: {
    ...TYPOGRAPHY.heading,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  modalBody: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginVertical: SPACING.md,
  },
  modalActions: {
    flexDirection: 'row',
    width: '100%',
    gap: SPACING.sm,
  },
  modalBtn: {
    flex: 1,
  },
  detailsList: {
    width: '100%',
    marginTop: SPACING.md,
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
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
  },
  closeModalBtn: {
    width: '100%',
  },
});
