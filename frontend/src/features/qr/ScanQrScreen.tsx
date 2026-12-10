import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton, ScreenContainer } from '../../components';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

/**
 * Placeholder screen for Member 4 (QR Scanning & Simulated QR Payment).
 * Member 4 will implement camera QR scanning, merchant/recipient extraction,
 * confirmation UI, and connect to shared transactionService once Member 2 supports
 * phone/UPI recipient identifiers.
 */
export const ScanQrScreen: React.FC<AppScreenProps<'ScanQR'>> = ({
  navigation,
}) => {
  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.iconBox}>
          <Ionicons name="qr-code-outline" size={64} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>Scan QR to Pay</Text>
        <Text style={styles.description}>
          Module Ready for Member 4: Camera QR scanning, merchant/recipient
          detail extraction, recipient confirmation, and simulated UPI payment.
        </Text>

        <View style={styles.contractBox}>
          <Text style={styles.contractTitle}>Integration Notes</Text>
          <Text style={styles.contractItem}>
            • Location: src/features/qr/ScanQrScreen.tsx
          </Text>
          <Text style={styles.contractItem}>
            • Backend dependency: Recipient lookup & phone/UPI transfer support
            in POST /transactions/send (Pending – Member 2)
          </Text>
          <Text style={styles.contractItem}>
            • Shared route: Can navigate to SendMoney with pre-filled recipient
            params
          </Text>
        </View>

        <PrimaryButton
          title="Go to Send Money"
          iconName="send-outline"
          onPress={() => navigation.navigate('SendMoney')}
          variant="secondary"
          style={styles.buttonGap}
        />

        <PrimaryButton
          title="Back to Home"
          iconName="home-outline"
          onPress={() => navigation.navigate('Home')}
          variant="outline"
        />
      </View>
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
  },
  iconBox: {
    alignSelf: 'center',
    width: 112,
    height: 112,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  contractBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  contractTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.xs,
  },
  contractItem: {
    ...TYPOGRAPHY.caption,
    marginBottom: 4,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
