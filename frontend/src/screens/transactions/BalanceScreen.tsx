import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const BalanceScreen: React.FC<AppScreenProps<'Balance'>> = ({
  navigation,
}) => {
  const { isAuthenticated, isDemoPreview } = useAuth();

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="wallet-outline" size={44} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>Check Balance</Text>
        <Text style={styles.subtitle}>
          Dedicated PIN-protected balance enquiry and bank account selection
          APIs are Pending – Member 2.
        </Text>
      </View>

      {isDemoPreview || !isAuthenticated ? (
        <ErrorMessage
          variant="warning"
          message="Demo Preview Mode: No fake balance is displayed. Balance enquiry requires a verified session and Member 2's balance endpoint."
        />
      ) : (
        <ErrorMessage
          variant="warning"
          message="Pending – Member 2: Dedicated balance enquiry endpoint is not yet available in backend/app/routes."
        />
      )}

      <PrimaryButton
        title="Back to Home"
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="primary"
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
  },
});
