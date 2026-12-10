import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/api';
import { ApiError, AppScreenProps, UserProfile } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const ProfileScreen: React.FC<AppScreenProps<'Profile'>> = ({
  navigation,
}) => {
  const { isAuthenticated, isDemoPreview, profile, session } = useAuth();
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
        apiErr.message ||
          'Failed to load profile from GET /users/me.'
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

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={40} color={COLORS.textOnPrimary} />
        </View>
        <Text style={styles.name}>
          {loadedProfile?.full_name || session?.fullName || 'SwarPay User'}
        </Text>
        <Text style={styles.subtitle}>
          {isDemoPreview ? 'Demo Preview Profile' : 'Authenticated Profile'}
        </Text>
      </View>

      {isDemoPreview ? (
        <ErrorMessage
          variant="warning"
          message="Demo Preview Mode: Sign in with a verified backend session to load real profile data from GET /users/me."
        />
      ) : null}

      <ErrorMessage message={error} variant="error" />
      {loading ? <LoadingIndicator message="Loading profile..." /> : null}

      {loadedProfile ? (
        <View style={styles.detailsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Mobile Number</Text>
            <Text style={styles.value}>{loadedProfile.phone}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{loadedProfile.email}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Account Type</Text>
            <Text style={styles.value}>{loadedProfile.account_type}</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.bankCard}>
        <Text style={styles.bankTitle}>Bank Accounts</Text>
        <Text style={styles.bankNote}>
          Explicit Personal / Business bank account linking and management APIs
          are Pending – Member 2.
        </Text>
      </View>

      {isAuthenticated && !loading ? (
        <PrimaryButton
          title="Refresh Profile"
          iconName="refresh-outline"
          onPress={fetchProfile}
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
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
