import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, RADII, SPACING } from '../utils/theme';

export interface ErrorMessageProps {
  message: string | null | undefined;
  variant?: 'error' | 'warning' | 'success';
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  variant = 'error',
}) => {
  const { language, announceError } = useLanguage();
  const lastAnnouncedRef = useRef<string | null>(null);

  useEffect(() => {
    const trimmed = typeof message === 'string' ? message.trim() : '';
    if (variant !== 'error' || !trimmed) {
      lastAnnouncedRef.current = null;
      return;
    }

    const signature = `${language}::${trimmed}`;
    if (lastAnnouncedRef.current === signature) {
      return;
    }

    lastAnnouncedRef.current = signature;
    void announceError(trimmed, undefined, { language });
  }, [announceError, language, message, variant]);

  if (!message) {
    return null;
  }

  const palette =
    variant === 'success'
      ? {
          bg: COLORS.secondaryLight,
          border: COLORS.secondary,
          text: COLORS.secondaryDark,
          icon: 'checkmark-circle' as const,
        }
      : variant === 'warning'
        ? {
            bg: COLORS.warningLight,
            border: COLORS.warning,
            text: COLORS.warning,
            icon: 'alert-circle' as const,
          }
        : {
            bg: COLORS.errorLight,
            border: COLORS.error,
            text: COLORS.error,
            icon: 'warning' as const,
          };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
      accessibilityRole="alert"
    >
      <Ionicons
        name={palette.icon}
        size={22}
        color={palette.text}
        style={styles.icon}
      />
      <Text style={[styles.text, { color: palette.text }]}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  icon: {
    marginRight: SPACING.sm,
    marginTop: 2,
  },
  text: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
});
