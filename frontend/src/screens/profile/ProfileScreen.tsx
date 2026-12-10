import React, { useEffect, useState } from 'react';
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
import { userService } from '../../services/api';
import { ApiError, AppScreenProps, UserProfile } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const ProfileScreen: React.FC<AppScreenProps<'Profile'>> = ({
  navigation,
}) => {
  const { isAuthenticated, isDemoPreview, profile, session } = useAuth();
  const { activeAccount } = useBankAccounts();
  const { t } = useLanguage();
  const [loadedProfile, setLoadedProfile] = useState<UserProfile | null>(profile);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userService.getMyProfile();
      setLoadedProfile(response.user);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(
        apiErr.message || 'Failed to load profile from GET /users/me.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && !isDemoPreview) {
      void fetchProfile();
    }
  }, [isAuthenticated, isDemoPreview]);

  const displayName =
    loadedProfile?.full_name || session?.fullName || t.home.guestName;
  const activeAccountSummary = activeAccount
    ? `${activeAccount.displayName} (${
        activeAccount.accountType === 'business'
          ? t.common.business
          : t.common.personal
      } • ${activeAccount.maskedAccountNumber})`
    : t.home.noAccountSelected;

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

      {loadedProfile ? (
        <View style={styles.detailsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>{t.profile.mobileLabel}</Text>
            <Text style={styles.value}>{loadedProfile.phone}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t.profile.emailLabel}</Text>
            <Text style={styles.value}>{loadedProfile.email}</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.bankCard}>
        <Text style={styles.bankTitle}>{t.profile.activeAccountLabel}</Text>
        <Text style={styles.bankNote}>{activeAccountSummary}</Text>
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
  bankCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.lg,
  },
  bankTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  bankNote: {
    ...TYPOGRAPHY.body,
    color: COLORS.primaryDark,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
