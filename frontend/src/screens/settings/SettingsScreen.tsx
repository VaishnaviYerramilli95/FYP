import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton, ScreenContainer } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { getApiBaseUrl, isApiConfigured } from '../../services/api';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const SettingsScreen: React.FC<AppScreenProps<'Settings'>> = ({
  navigation,
}) => {
  const { signOut } = useAuth();
  const apiConfigured = isApiConfigured();
  const baseUrl = getApiBaseUrl();

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <Text style={styles.title}>App Settings</Text>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Language Support</Text>
          <Text style={styles.value}>English & Telugu (తెలుగు)</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Backend API Configuration</Text>
          <Text style={styles.value}>
            {apiConfigured
              ? `Configured (${baseUrl})`
              : 'Not configured (set EXPO_PUBLIC_API_BASE_URL in .env)'}
          </Text>
        </View>
      </View>

      <PrimaryButton
        title="Open Voice Assistant & Help"
        iconName="mic-outline"
        onPress={() => navigation.navigate('VoiceAssistant')}
        variant="secondary"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title="Logout"
        iconName="log-out-outline"
        onPress={() => void signOut()}
        variant="danger"
        style={styles.buttonGap}
      />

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
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.md,
  },
  infoRow: {
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  label: {
    ...TYPOGRAPHY.caption,
  },
  value: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    marginTop: 2,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
