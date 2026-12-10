import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  InputField,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import {
  generateSimulatedAccountNumber,
  useBankAccounts,
} from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  parseSpokenNameOrText,
  parseSpokenUpiId,
} from '../../features/voice/fieldParsers';
import { AccountType, ApiError, AppScreenProps, BankAccount } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { normalizeDigits } from '../../utils/validation';

export const ManageAccountsScreen: React.FC<
  AppScreenProps<'ManageAccounts'>
> = ({ navigation }) => {
  const {
    accounts,
    activeAccount,
    backendSyncPending,
    ownerScopeKey,
    addAccount,
    selectActiveAccount,
    removeAccount,
  } = useBankAccounts();
  const { t, speak } = useLanguage();

  const [displayName, setDisplayName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('personal');
  const [rawAccNumber, setRawAccNumber] = useState('');
  const [upiId, setUpiId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [accountPendingRemoval, setAccountPendingRemoval] =
    useState<BankAccount | null>(null);
  const [selectedDetailsAccount, setSelectedDetailsAccount] =
    useState<BankAccount | null>(null);

  const handleGenerateDemoId = () => {
    setRawAccNumber(generateSimulatedAccountNumber());
    setFormError(null);
  };

  const handleAddAccount = async () => {
    if (submitting) {
      return;
    }
    setFormError(null);
    if (!displayName.trim()) {
      setFormError(t.validation.accountNameRequired);
      return;
    }
    const digits = normalizeDigits(rawAccNumber);
    if (digits.length < 4) {
      setFormError(t.validation.simulatedAccRequired);
      return;
    }

    setSubmitting(true);
    try {
      await addAccount({
        displayName: displayName.trim(),
        accountType,
        rawAccountNumber: digits,
        upiId: upiId.trim() || undefined,
      });

      setDisplayName('');
      setRawAccNumber('');
      setUpiId('');
      setAccountType('personal');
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
    ? `${t.accounts.voiceSummaryPrefix} ${activeAccount.displayName}, ${
        activeAccount.accountType === 'business'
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

      {backendSyncPending ? (
        <ErrorMessage variant="warning" message={t.accounts.pendingBackendBanner} />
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
                <View style={styles.accountTitleBlock}>
                  <Text style={styles.accountName}>{acc.displayName}</Text>
                  <Text style={styles.accountMask}>
                    {acc.maskedAccountNumber}
                    {acc.upiId ? ` • ${acc.upiId}` : ''}
                  </Text>
                </View>

                <View style={styles.badgeColumn}>
                  <View
                    style={[
                      styles.typeBadge,
                      acc.accountType === 'business'
                        ? styles.businessBadge
                        : styles.personalBadge,
                    ]}
                  >
                    <Text style={styles.typeBadgeText}>
                      {acc.accountType === 'business'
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

        <InputField
          label={t.auth.accountNameLabel}
          placeholder={t.auth.accountNamePlaceholder}
          value={displayName}
          onChangeText={setDisplayName}
          leftIcon="business-outline"
          editable={!submitting}
          speakOnBlur
          enableVoiceInput
          voiceParser={(transcript) => {
            const parsed = parseSpokenNameOrText(transcript);
            return parsed
              ? { value: parsed }
              : { error: t.validation.accountNameRequired };
          }}
          onVoiceValue={setDisplayName}
        />

        <Text style={styles.typeLabel}>{t.auth.accountTypeLabel}</Text>
        <View style={styles.typeRow}>
          <TouchableOpacity
            onPress={() => setAccountType('personal')}
            accessibilityRole="button"
            style={[
              styles.typeOption,
              accountType === 'personal' ? styles.typeOptionActive : null,
            ]}
          >
            <Text
              style={[
                styles.typeOptionText,
                accountType === 'personal' ? styles.typeOptionTextActive : null,
              ]}
            >
              {t.common.personal}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setAccountType('business')}
            accessibilityRole="button"
            style={[
              styles.typeOption,
              accountType === 'business' ? styles.typeOptionActive : null,
            ]}
          >
            <Text
              style={[
                styles.typeOptionText,
                accountType === 'business' ? styles.typeOptionTextActive : null,
              ]}
            >
              {t.common.business}
            </Text>
          </TouchableOpacity>
        </View>

        <InputField
          label={t.auth.simulatedAccNumberLabel}
          placeholder={t.auth.simulatedAccNumberPlaceholder}
          value={rawAccNumber}
          onChangeText={(text) =>
            setRawAccNumber(normalizeDigits(text).slice(0, 12))
          }
          keyboardType="number-pad"
          maxLength={12}
          leftIcon="card-outline"
          editable={!submitting}
        />

        <PrimaryButton
          title={t.auth.generateDemoAccountBtn}
          iconName="sparkles-outline"
          onPress={handleGenerateDemoId}
          variant="outline"
          style={styles.buttonGap}
          disabled={submitting}
        />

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

      {/* Account Details Modal */}
      <Modal
        visible={Boolean(selectedDetailsAccount)}
        transparent
        animationType="fade"
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Ionicons name="card-outline" size={44} color={COLORS.primary} />
            <Text style={styles.modalTitle}>{t.accounts.detailsModalTitle}</Text>
            {selectedDetailsAccount ? (
              <View style={styles.detailsList}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t.accounts.detailsNameLabel}</Text>
                  <Text style={styles.detailValue}>{selectedDetailsAccount.displayName}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t.accounts.detailsTypeLabel}</Text>
                  <Text style={styles.detailValue}>
                    {selectedDetailsAccount.accountType === 'business'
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
                <Text style={styles.simulatedNote}>{t.accounts.detailsSimulatedNotice}</Text>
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

      {/* Confirm Removal Modal */}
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
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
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
    marginBottom: SPACING.md,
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
  simulatedNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warning,
    marginTop: SPACING.sm,
  },
  closeModalBtn: {
    width: '100%',
  },
});
