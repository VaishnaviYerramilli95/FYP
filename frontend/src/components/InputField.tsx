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
import { VoiceActionButton } from './VoiceActionButton';

export interface VoiceFieldParseResult {
  value?: string;
  readback?: string;
  error?: string;
}

export interface InputFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  helperText?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  isSecret?: boolean;
  onVoiceInputPress?: () => void;
  enableVoiceInput?: boolean;
  onVoiceValue?: (parsedValue: string) => void;
  voiceParser?: (transcript: string) => VoiceFieldParseResult;
  confirmVoiceInput?: boolean;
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
  enableVoiceInput = false,
  onVoiceValue,
  voiceParser,
  confirmVoiceInput = false,
  speakOnBlur = false,
  formatReadback,
  style,
  value,
  onBlur,
  ...rest
}) => {
  const { t, speak } = useLanguage();
  const [hidden, setHidden] = useState(isSecret);
  const [voiceError, setVoiceError] = useState<string | null>(null);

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

  const handleVoiceTranscript = (rawTranscript: string) => {
    // Safety guard: never voice-fill secret fields.
    if (isSecret) {
      return;
    }

    setVoiceError(null);

    if (voiceParser) {
      const parsed = voiceParser(rawTranscript);
      if (parsed.error || !parsed.value) {
        const errText = parsed.error || t.voice.invalidVoiceFieldValue;
        setVoiceError(errText);
        void speak(errText);
        return;
      }
      onVoiceValue?.(parsed.value);
      const readback =
        parsed.readback ||
        (formatReadback ? formatReadback(parsed.value) : `${label}: ${parsed.value}`);
      if (readback) {
        void speak(readback);
      }
      return;
    }

    const clean = rawTranscript.trim();
    if (!clean) {
      setVoiceError(t.voice.invalidVoiceFieldValue);
      return;
    }
    onVoiceValue?.(clean);
    const readback = formatReadback ? formatReadback(clean) : `${label}: ${clean}`;
    void speak(readback);
  };

  const showUnifiedVoiceMic = !isSecret && (enableVoiceInput || Boolean(onVoiceValue));
  const displayedError = error || voiceError;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputWrapper,
          displayedError ? styles.inputWrapperError : null,
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={22}
            color={displayedError ? COLORS.error : COLORS.primary}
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

        {showUnifiedVoiceMic ? (
          <VoiceActionButton
            mode="listen"
            compact
            label={`${t.help.micInputButton} ${label}`}
            speakReadback={false}
            confirmBeforeApply={confirmVoiceInput}
            formatConfirmationText={(transcript) => {
              if (voiceParser) {
                const parsed = voiceParser(transcript);
                if (parsed.value && parsed.readback) {
                  return parsed.readback;
                }
                if (parsed.value && formatReadback) {
                  return formatReadback(parsed.value);
                }
              }
              return `${label}: ${transcript}`;
            }}
            onTranscript={handleVoiceTranscript}
            onRecognitionError={(msg) => setVoiceError(msg)}
          />
        ) : !isSecret && onVoiceInputPress ? (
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

      {displayedError ? (
        <Text style={styles.errorText}>{displayedError}</Text>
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
