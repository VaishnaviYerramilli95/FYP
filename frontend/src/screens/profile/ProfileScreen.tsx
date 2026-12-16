import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { userService } from '../../services/api';
import { ApiError, AppScreenProps, UserProfile } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';

export const ProfileScreen: React.FC<AppScreenProps<'Profile'>> = ({
  navigation,
}) => {
  const { isAuthenticated, isDemoPreview, profile, session } = useAuth();
  const { accounts, activeAccount } = useBankAccounts();
  const { t } = useLanguage();
  const [loadedProfile, setLoadedProfile] = useState<UserProfile | null>(
    profile
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userService.getMyProfile();
      setLoadedProfile(response.user);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || t.profile.loadFailedError);
    } finally {
      setLoading(false);
    }
  }, [t.profile.loadFailedError]);

  useEffect(() => {
    if (isAuthenticated && !isDemoPreview) {
      void fetchProfile();
    }
  }, [isAuthenticated, isDemoPreview, fetchProfile]);

  const displayName =
    loadedProfile?.full_name || session?.fullName || t.home.guestName;
  const mobileNumber = loadedProfile?.phone || session?.phone || '';

  const activeAccountSummary = activeAccount
    ? `${activeAccount.bankName || activeAccount.displayName} (${
        activeAccount.accountType === 'current'
          ? t.common.business
          : t.common.personal
      } • ${activeAccount.maskedAccountNumber})`
    : t.home.noAccountSelected;

  const availableTypesSummary = `${t.common.personal}, ${t.common.business}`;

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={40} color={COLORS.textOnPrimary} />
        </View>
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.subtitle}>
          {isDemoPreview
            ? t.profile.demoProfileLabel
            : t.profile.authProfileLabel}
        </Text>
      </View>

      <VoiceActionButton
        mode="speak"
        label={t.profile.readProfileAloud}
        textToSpeak={`${displayName}. ${t.profile.activeAccountLabel}: ${activeAccountSummary}`}
        style={styles.buttonGap}
      />

      {isDemoPreview ? (
        <ErrorMessage variant="warning" message={t.profile.demoNotice} />
      ) : null}

      <ErrorMessage message={error} variant="error" />
      {loading ? <LoadingIndicator message={t.common.loading} /> : null}

      <View style={styles.detailsCard}>
        {mobileNumber ? (
          <View style={styles.row}>
            <Text style={styles.label}>{t.profile.mobileLabel}</Text>
            <Text style={styles.value}>{mobileNumber}</Text>
          </View>
        ) : null}
        <View style={styles.row}>
          <Text style={styles.label}>{t.profile.availableTypesLabel}</Text>
          <Text style={styles.value}>{availableTypesSummary}</Text>
        </View>
      </View>

      <View style={styles.bankCard}>
        <Text style={styles.bankTitle}>{t.profile.activeAccountLabel}</Text>
        {activeAccount ? (
          <View style={styles.activeRow}>
            <BankLogo
              bankId={activeAccount.bankId}
              bankName={activeAccount.bankName || activeAccount.displayName}
              size={44}
            />
            <View style={styles.activeInfo}>
              <Text style={styles.bankNote}>{activeAccountSummary}</Text>
              {activeAccount.balance !== undefined ? (
                <Text style={styles.activeBalText}>
                  {formatCurrencyINR(activeAccount.balance)}
                </Text>
              ) : null}
            </View>
          </View>
        ) : (
          <Text style={styles.bankNote}>{t.home.noAccountSelected}</Text>
        )}
      </View>

      <View style={styles.detailsCard}>
        <Text style={styles.sectionHeading}>{t.profile.allAccountsLabel}</Text>
        {accounts.length === 0 ? (
          <Text style={styles.emptyText}>{t.accounts.emptyList}</Text>
        ) : (
          accounts.map((acc) => {
            const isActive = activeAccount?.id === acc.id;
            return (
              <View key={acc.id} style={styles.accountRow}>
                <BankLogo
                  bankId={acc.bankId}
                  bankName={acc.bankName || acc.displayName}
                  size={40}
                />
                <View style={styles.accountRowInfo}>
                  <Text style={styles.value}>
                    {acc.bankName || acc.displayName}
                  </Text>
                  <Text style={styles.label}>
                    {acc.accountType === 'current'
                      ? t.common.business
                      : t.common.personal}{' '}
                    • {acc.maskedAccountNumber}
                    {acc.balance !== undefined
                      ? ` • ${formatCurrencyINR(acc.balance)}`
                      : ''}
                  </Text>
                </View>
                {isActive ? (
                  <View style={styles.activePill}>
                    <Text style={styles.activePillText}>
                      {t.accounts.activeBadge}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      <PrimaryButton
        title={t.profile.manageAccountsButton}
        iconName="card-outline"
        onPress={() => navigation.navigate('ManageAccounts')}
        variant="primary"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.profile.replayTutorialButton}
        iconName="school-outline"
        onPress={() => navigation.navigate('Tutorial')}
        variant="secondary"
        style={styles.buttonGap}
      />

      {isAuthenticated && !loading ? (
        <PrimaryButton
          title={t.profile.refreshButton}
          iconName="refresh-outline"
          onPress={() => void fetchProfile()}
          variant="secondary"
          style={styles.buttonGap}
        />
      ) : null}

      <PrimaryButton
        title={t.navigation.settings}
        iconName="settings-outline"
        onPress={() => navigation.navigate('Settings')}
        variant="outline"
        style={styles.buttonGap}
      />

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
  avatar: {
    width: 76,
    height: 76,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  name: {
    ...TYPOGRAPHY.heading,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
  },
  detailsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  sectionHeading: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
    marginBottom: SPACING.xs,
  },
  row: {
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: {
    ...TYPOGRAPHY.caption,
  },
  value: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  accountRowInfo: {
    flex: 1,
    paddingRight: SPACING.xs,
  },
  activePill: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  activePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
  bankCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  activeInfo: {
    flex: 1,
  },
  bankTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
  },
  bankNote: {
    ...TYPOGRAPHY.body,
    color: COLORS.primaryDark,
  },
  activeBalText: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.secondaryDark,
    marginTop: 2,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
