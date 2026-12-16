import React, { useState } from 'react';
import {
  NativeSyntheticEvent,
  Platform,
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
  const { t, speak, announceError } = useLanguage();
  const [hidden, setHidden] = useState(isSecret);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const handleBlur = (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
    onBlur?.(e);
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
    if (isSecret) {
      return;
    }

    setVoiceError(null);

    if (voiceParser) {
      const parsed = voiceParser(rawTranscript);
      if (parsed.error || !parsed.value) {
        const errText = parsed.error || t.voice.invalidVoiceFieldValue;
        setVoiceError(errText);
        void announceError(errText, undefined, { force: true });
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
      void announceError(t.voice.invalidVoiceFieldValue, undefined, { force: true });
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
          style={[styles.input, rest.multiline ? styles.multilineInput : null, style]}
          placeholderTextColor={COLORS.muted}
          secureTextEntry={isSecret ? hidden : false}
          textAlignVertical={rest.multiline ? 'top' : 'center'}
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
            onRecognitionError={(msg) => {
              setVoiceError(msg);
              void announceError(msg, undefined, { force: true });
            }}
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
    minHeight: 60,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
  },
  inputWrapperError: {
    borderColor: COLORS.error,
  },
  leftIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: 17,
    minHeight: 48,
    color: COLORS.textPrimary,
    paddingVertical: Platform.OS === 'android' ? 10 : SPACING.sm,
    includeFontPadding: false,
  },
  multilineInput: {
    lineHeight: 24,
    paddingTop: SPACING.sm,
  },
  micButton: {
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
    minHeight: 44,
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
