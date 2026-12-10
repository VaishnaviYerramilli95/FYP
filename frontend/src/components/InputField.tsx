import React, { useState } from 'react';
import {
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TextInput,
  TextInputFocusEventData,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../utils/theme';

export interface InputFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  helperText?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  isSecret?: boolean;
  onVoiceInputPress?: () => void;
  speakOnBlur?: boolean;
  formatReadback?: (value: string) => string;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  error,
  helperText,
  leftIcon,
  isSecret = false,
  onVoiceInputPress,
  speakOnBlur = false,
  formatReadback,
  style,
  value,
  onBlur,
  ...rest
}) => {
  const { t, speak } = useLanguage();
  const [hidden, setHidden] = useState(isSecret);

  const handleBlur = (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
    onBlur?.(e);
    // Never read secret values (PINs, passwords, full account numbers) aloud,
    // and never speak on every keystroke—only on explicit field completion/blur.
    if (speakOnBlur && !isSecret && typeof value === 'string' && value.trim()) {
      const readbackText = formatReadback
        ? formatReadback(value.trim())
        : `${label}: ${value.trim()}`;
      if (readbackText) {
        void speak(readbackText);
      }
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputWrapper,
          error ? styles.inputWrapperError : null,
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={22}
            color={error ? COLORS.error : COLORS.primary}
            style={styles.leftIcon}
          />
        ) : null}

        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={COLORS.muted}
          secureTextEntry={isSecret ? hidden : false}
          accessibilityLabel={label}
          value={value}
          onBlur={handleBlur}
          {...rest}
        />

        {!isSecret && onVoiceInputPress ? (
          <TouchableOpacity
            onPress={onVoiceInputPress}
            accessibilityRole="button"
            accessibilityLabel={`${t.help.micInputButton} ${label}`}
            style={styles.micButton}
          >
            <Ionicons name="mic-outline" size={22} color={COLORS.secondaryDark} />
          </TouchableOpacity>
        ) : null}

        {isSecret ? (
          <TouchableOpacity
            onPress={() => setHidden((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={
              hidden
                ? `${t.auth.showLabel} ${label}`
                : `${t.auth.hideLabel} ${label}`
            }
            style={styles.toggleButton}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={22}
              color={COLORS.textSecondary}
            />
            <Text style={styles.toggleText}>
              {hidden ? t.auth.showLabel : t.auth.hideLabel}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.xs,
    color: COLORS.textPrimary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
  },
  inputWrapperError: {
    borderColor: COLORS.error,
  },
  leftIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    color: COLORS.textPrimary,
    paddingVertical: SPACING.sm,
  },
  micButton: {
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: 4,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.error,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
