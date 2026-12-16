import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BankLogo,
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import { accountService } from '../../services/api';
import { formatAmountForSpeech } from '../../services/speech';
import { ApiError, AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  formatCurrencyINR,
  normalizeDigits,
  validatePin,
} from '../../utils/validation';

export const BalanceScreen: React.FC<AppScreenProps<'Balance'>> = ({
  navigation,
}) => {
  const { isAuthenticated, isDemoPreview } = useAuth();
  const { accounts, activeAccount, selectActiveAccount, refreshAccounts } =
    useBankAccounts();
  const { language, t, speak } = useLanguage();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    activeAccount?.id ?? null
  );
  const [pin, setPin] = useState('');
  const [balanceRevealed, setBalanceRevealed] = useState(false);
  const [revealedAmount, setRevealedAmount] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const chosenAccount =
    accounts.find((a) => a.id === selectedAccountId) || activeAccount || null;

  const handleSelectAccount = async (accountId: string) => {
    setSelectedAccountId(accountId);
    setBalanceRevealed(false);
    setRevealedAmount(null);
    setError(null);
    setStatusMessage(null);
    await selectActiveAccount(accountId);
  };

  const handleRevealBalance = async () => {
    if (loading) {
      return;
    }

    setError(null);
    setStatusMessage(null);

    if (isDemoPreview || !isAuthenticated) {
      setPin('');
      setError(t.balance.demoOrAuthMessage);
      return;
    }

    if (!chosenAccount) {
      setError(t.balance.noAccountSelectedError);
      return;
    }

    const pinErr = validatePin(pin, t.validation);
    if (pinErr) {
      setError(pinErr);
      return;
    }

    const submittedPin = pin;
    setPin('');
    setLoading(true);

    try {
      const response = await accountService.getBalance({
        account_id: chosenAccount.id,
        pin: submittedPin,
      });
      setRevealedAmount(response.balance);
      setBalanceRevealed(true);
      void refreshAccounts();
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.status === 404 || apiErr.status === 405 || apiErr.status === 501) {
        setStatusMessage(t.balance.pendingMessage);
      } else {
        setError(apiErr.message || t.balance.pendingMessage);
      }
      setBalanceRevealed(false);
      setRevealedAmount(null);
    } finally {
      setLoading(false);
    }
  };

  const handleHideBalance = () => {
    setBalanceRevealed(false);
    setRevealedAmount(null);
    setError(null);
    setStatusMessage(null);
  };

  const handleSpeakBalance = () => {
    if (!isAuthenticated || isDemoPreview || !balanceRevealed || !revealedAmount) {
      return;
    }
    const accountName = chosenAccount?.displayName || t.balance.accountBalanceLabel;
    const spokenAmount = formatAmountForSpeech(revealedAmount, language);
    void speak(`${t.balance.balanceSpeechPrefix} ${accountName}: ${spokenAmount}`);
  };

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="wallet-outline" size={44} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>{t.balance.screenTitle}</Text>
        <Text style={styles.subtitle}>{t.balance.subtitle}</Text>

        {accounts.length > 0 ? (
          <View style={styles.accountSelectorBlock}>
            <Text style={styles.selectorLabel}>{t.balance.selectAccountLabel}</Text>
            <View style={styles.accountChips}>
              {accounts.map((acc) => {
                const isSelected = chosenAccount?.id === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    onPress={() => void handleSelectAccount(acc.id)}
                    accessibilityRole="button"
                    style={[
                      styles.accountChip,
                      isSelected ? styles.accountChipActive : null,
                    ]}
                  >
                    <View style={styles.accountChipInner}>
                      <BankLogo
                        bankId={acc.bankId}
                        bankName={acc.bankName || acc.displayName}
                        size={22}
                      />
                      <Text
                        style={[
                          styles.accountChipText,
                          isSelected ? styles.accountChipTextActive : null,
                        ]}
                      >
                        {acc.bankName || acc.displayName} ({acc.maskedAccountNumber})
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.balanceBox}>
          {chosenAccount ? (
            <View style={styles.balanceBankRow}>
              <BankLogo
                bankId={chosenAccount.bankId}
                bankName={chosenAccount.bankName || chosenAccount.displayName}
                size={32}
              />
              <Text style={styles.balanceLabel}>
                {`${chosenAccount.bankName || chosenAccount.displayName} • ${chosenAccount.maskedAccountNumber}`}
              </Text>
            </View>
          ) : (
            <Text style={styles.balanceLabel}>
              {t.balance.accountBalanceLabel}
            </Text>
          )}
          <Text style={styles.balanceValue}>
            {balanceRevealed && revealedAmount !== null
              ? formatCurrencyINR(revealedAmount)
              : t.balance.hiddenValue}
          </Text>
          {!balanceRevealed ? (
            <Text style={styles.balanceHint}>{t.balance.enterPinPrompt}</Text>
          ) : null}
        </View>
      </View>

      <VoiceActionButton
        mode="speak"
        label={t.common.listenInstructions}
        textToSpeak={`${t.balance.subtitle} ${t.balance.enterPinPrompt}`}
        style={styles.buttonGap}
      />

      {isDemoPreview || !isAuthenticated ? (
        <ErrorMessage variant="warning" message={t.balance.demoOrAuthMessage} />
      ) : null}

      <ErrorMessage message={error} variant="error" />
      <ErrorMessage message={statusMessage} variant="warning" />

      {!balanceRevealed && isAuthenticated && !isDemoPreview ? (
        <InputField
          label={t.auth.pinLabel}
          placeholder={t.auth.pinPlaceholder}
          value={pin}
          onChangeText={(text) => {
            setPin(normalizeDigits(text).slice(0, 6));
            if (error) setError(null);
          }}
          keyboardType="number-pad"
          maxLength={6}
          leftIcon="lock-closed-outline"
          isSecret
          editable={!loading}
        />
      ) : null}

      {loading ? (
        <LoadingIndicator message={t.balance.checkingMessage} />
      ) : (
        <View>
          {balanceRevealed && revealedAmount !== null ? (
            <>
              <PrimaryButton
                title={t.balance.speakBalanceButton}
                iconName="volume-high-outline"
                onPress={handleSpeakBalance}
                variant="primary"
                style={styles.buttonGap}
              />
              <PrimaryButton
                title={t.balance.hideButton}
                iconName="eye-off-outline"
                onPress={handleHideBalance}
                variant="secondary"
                style={styles.buttonGap}
              />
            </>
          ) : (
            <PrimaryButton
              title={error || statusMessage ? t.common.retry : t.balance.revealButton}
              iconName={error || statusMessage ? 'refresh-outline' : 'eye-outline'}
              onPress={() => void handleRevealBalance()}
              variant="secondary"
              style={styles.buttonGap}
            />
          )}
        </View>
      )}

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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  accountSelectorBlock: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  selectorLabel: {
    ...TYPOGRAPHY.subheading,
    fontSize: 15,
    marginBottom: SPACING.xs,
  },
  accountChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  accountChip: {
    borderRadius: RADII.full,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    minHeight: 40,
    justifyContent: 'center',
  },
  accountChipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountChipActive: {
    backgroundColor: COLORS.primary,
  },
  accountChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  accountChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  balanceBox: {
    width: '100%',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  balanceBankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: 4,
  },
  balanceLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
  },
  balanceValue: {
    ...TYPOGRAPHY.title,
    color: COLORS.primaryDark,
    marginVertical: SPACING.xs,
    letterSpacing: 2,
  },
  balanceHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
