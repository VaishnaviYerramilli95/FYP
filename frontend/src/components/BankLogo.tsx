import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { findBankDefinition } from '../constants/banks';
import { COLORS, RADII } from '../utils/theme';

export interface BankLogoProps {
  bankId?: string | null;
  bankName?: string | null;
  size?: number;
}

export const BankLogo: React.FC<BankLogoProps> = ({
  bankId,
  bankName,
  size = 44,
}) => {
  const matched = findBankDefinition(bankId, bankName);
  const padding = Math.max(4, Math.round(size * 0.12));
  const innerSize = size - padding * 2;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: RADII.md,
          padding,
        },
      ]}
    >
      {matched?.logo ? (
        <Image
          source={matched.logo}
          style={{ width: innerSize, height: innerSize }}
          resizeMode="contain"
          accessibilityLabel={matched.name}
        />
      ) : (
        <Ionicons
          name="business-outline"
          size={Math.round(size * 0.52)}
          color={COLORS.primary}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
