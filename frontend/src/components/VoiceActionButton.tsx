import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { matchVoiceIntent } from '../features/voice/intentMatcher';
import {
  SpeechCaptureSession,
  startSpeechCapture,
} from '../features/voice/speechRecognition';
import { VoiceCommandMatch, VoiceRecognitionPhase } from '../features/voice/types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../utils/theme';

export interface VoiceActionButtonProps {
  mode?: 'speak' | 'listen';
  compact?: boolean;
  label?: string;
  textToSpeak?: string;
  onPress?: () => void;
  onTranscript?: (transcript: string) => void;
  onIntentMatched?: (match: VoiceCommandMatch) => void;
  onRecognitionError?: (message: string) => void;
  readbackPrefix?: string;
  speakReadback?: boolean;
  confirmBeforeApply?: boolean;
  formatConfirmationText?: (transcript: string) => string;
  disabled?: boolean;
  style?: ViewStyle;
}

/**
 * Unified reusable voice interaction component across every SwarPay module.
 * - mode="speak": reads `textToSpeak` aloud in the active language (Telugu/English).
 * - mode="listen": handles mic permissions, listening/processing/error states,
 *   BHASHINI / Web Speech recognition, optional readback & confirmation, and intent callbacks.
 */
export const VoiceActionButton: React.FC<VoiceActionButtonProps> = ({
  mode = 'speak',
  compact = false,
  label,
  textToSpeak,
  onPress,
  onTranscript,
  onIntentMatched,
  onRecognitionError,
  readbackPrefix,
  speakReadback = true,
  confirmBeforeApply = false,
  formatConfirmationText,
  disabled = false,
  style,
}) => {
  const { language, ttsVoiceAvailable, t, speak, stopSpeaking } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [phase, setPhase] = useState<VoiceRecognitionPhase>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingTranscript, setPendingTranscript] = useState<string | null>(
    null
  );
  const sessionRef = useRef<SpeechCaptureSession | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (sessionRef.current) {
        void sessionRef.current.cancel();
        sessionRef.current = null;
      }
    };
  }, []);

  const handleCancelListening = async () => {
    if (sessionRef.current) {
      const current = sessionRef.current;
      sessionRef.current = null;
      await current.cancel();
    }
    setPhase('idle');
    setErrorMsg(null);
  };

  const applyRecognizedTranscript = async (transcript: string) => {
    if (speakReadback) {
      const readback = formatConfirmationText
        ? formatConfirmationText(transcript)
        : readbackPrefix
          ? `${readbackPrefix}: ${transcript}`
          : `${t.voice.heardPrefix}: ${transcript}`;
      await speak(readback);
    }

    onTranscript?.(transcript);
    if (onIntentMatched) {
      onIntentMatched(matchVoiceIntent(transcript));
    }
  };

  const handleListenPress = async () => {
    if (phase === 'processing') {
      return;
    }

    if (phase === 'listening' && sessionRef.current) {
      const activeSession = sessionRef.current;
      sessionRef.current = null;
      setPhase('processing');
      const result = await activeSession.stopAndRecognize();
      if (!isMountedRef.current) {
        return;
      }
      if (!result.success || !result.transcript) {
        setPhase('error');
        const msg = result.errorMessage || t.voice.unknownCommandPrompt;
        setErrorMsg(msg);
        onRecognitionError?.(msg);
        return;
      }

      setPhase('idle');
      setErrorMsg(null);

      if (confirmBeforeApply) {
        setPendingTranscript(result.transcript);
        if (speakReadback) {
          const confirmSpeech = formatConfirmationText
            ? formatConfirmationText(result.transcript)
            : `${t.voice.heardPrefix}: ${result.transcript}`;
          void speak(confirmSpeech);
        }
        return;
      }

      await applyRecognizedTranscript(result.transcript);
      return;
    }

    // Start new speech capture session
    setErrorMsg(null);
    await stopSpeaking();
    const capture = await startSpeechCapture(language, {
      onStatusChange: (next) => {
        if (isMountedRef.current) {
          setPhase(next);
        }
      },
    });

    if (!isMountedRef.current) {
      if (capture.started) {
        await capture.session.cancel();
      }
      return;
    }

    if (!capture.started) {
      setPhase('error');
      const msg = capture.result.errorMessage || t.voice.unknownCommandPrompt;
      setErrorMsg(msg);
      onRecognitionError?.(msg);
      return;
    }

    sessionRef.current = capture.session;
    setPhase('listening');
  };

  const handlePress = async () => {
    if (disabled) {
      return;
    }

    if (mode === 'speak' && textToSpeak) {
      if (isSpeaking) {
        await stopSpeaking();
        setIsSpeaking(false);
        return;
      }
      setIsSpeaking(true);
      await speak(textToSpeak, () => setIsSpeaking(false));
      return;
    }

    if (mode === 'listen' && (onTranscript || onIntentMatched)) {
      await handleListenPress();
      return;
    }

    onPress?.();
  };

  const resolvedLabel =
    label ||
    (isSpeaking
      ? t.common.stopVoice
      : mode === 'listen'
        ? phase === 'listening'
          ? t.voice.listeningLabel
          : phase === 'processing'
            ? t.voice.processingLabel
            : phase === 'error'
              ? t.voice.retryVoiceLabel
              : t.voice.tapToSpeakCommand
        : t.common.listenInstructions);

  const iconName: keyof typeof Ionicons.glyphMap =
    isSpeaking
      ? 'stop-circle-outline'
      : mode === 'listen'
        ? phase === 'listening'
          ? 'radio'
          : phase === 'error'
            ? 'refresh-outline'
            : 'mic'
        : 'volume-high-outline';

  if (compact) {
    return (
      <>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => void handlePress()}
          disabled={disabled || phase === 'processing'}
          accessibilityRole="button"
          accessibilityLabel={resolvedLabel}
          style={[
            styles.compactBtn,
            phase === 'listening' ? styles.compactListening : null,
            phase === 'error' ? styles.compactError : null,
            disabled ? styles.disabled : null,
            style,
          ]}
        >
          {phase === 'processing' ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons
              name={iconName}
              size={22}
              color={
                phase === 'listening'
                  ? COLORS.textOnPrimary
                  : phase === 'error'
                    ? COLORS.error
                    : COLORS.secondaryDark
              }
            />
          )}
        </TouchableOpacity>

        <Modal visible={Boolean(pendingTranscript)} transparent animationType="fade">
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{t.voice.voiceConfirmTitle}</Text>
              <Text style={styles.modalPreview}>
                {pendingTranscript && formatConfirmationText
                  ? formatConfirmationText(pendingTranscript)
                  : pendingTranscript}
              </Text>
              <View style={styles.modalActions}>
                <TouchableOpacity
                  onPress={() => {
                    setPendingTranscript(null);
                    void handleListenPress();
                  }}
                  style={[styles.modalBtn, styles.modalBtnOutline]}
                >
                  <Text style={styles.modalBtnTextDark}>
                    {t.voice.voiceConfirmRetryBtn}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    const chosen = pendingTranscript;
                    setPendingTranscript(null);
                    if (chosen) {
                      void applyRecognizedTranscript(chosen);
                    }
                  }}
                  style={[styles.modalBtn, styles.modalBtnPrimary]}
                >
                  <Text style={styles.modalBtnTextLight}>
                    {t.voice.voiceConfirmUseBtn}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  return (
    <View style={style}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => void handlePress()}
        disabled={disabled || phase === 'processing'}
        accessibilityRole="button"
        accessibilityLabel={resolvedLabel}
        style={[
          styles.container,
          mode === 'listen' ? styles.listenVariant : styles.speakVariant,
          phase === 'listening' ? styles.listeningState : null,
          phase === 'error' ? styles.errorState : null,
          isSpeaking ? styles.activeState : null,
          disabled ? styles.disabled : null,
        ]}
      >
        <View style={styles.iconBadge}>
          {phase === 'processing' ? (
            <ActivityIndicator size="small" color={COLORS.textOnPrimary} />
          ) : (
            <Ionicons
              name={iconName}
              size={22}
              color={mode === 'listen' ? COLORS.textOnPrimary : COLORS.primaryDark}
            />
          )}
        </View>
        <Text
          style={[
            styles.label,
            mode === 'listen' ? styles.listenText : styles.speakText,
          ]}
        >
          {resolvedLabel}
        </Text>
      </TouchableOpacity>

      {mode === 'listen' && phase === 'listening' ? (
        <TouchableOpacity
          onPress={() => void handleCancelListening()}
          accessibilityRole="button"
          accessibilityLabel={t.common.cancel}
          style={styles.cancelBtn}
        >
          <Ionicons name="close-circle-outline" size={18} color={COLORS.error} />
          <Text style={styles.cancelBtnText}>{t.common.cancel}</Text>
        </TouchableOpacity>
      ) : null}

      {mode === 'speak' && language === 'te' && !ttsVoiceAvailable ? (
        <Text style={styles.ttsNotice}>{t.voice.ttsUnavailableNotice}</Text>
      ) : null}

      {mode === 'listen' && errorMsg ? (
        <Text style={styles.errorText}>{errorMsg}</Text>
      ) : null}

      <Modal visible={Boolean(pendingTranscript)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t.voice.voiceConfirmTitle}</Text>
            <Text style={styles.modalPreview}>
              {pendingTranscript && formatConfirmationText
                ? formatConfirmationText(pendingTranscript)
                : pendingTranscript}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => {
                  setPendingTranscript(null);
                  void handleListenPress();
                }}
                style={[styles.modalBtn, styles.modalBtnOutline]}
              >
                <Text style={styles.modalBtnTextDark}>
                  {t.voice.voiceConfirmRetryBtn}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const chosen = pendingTranscript;
                  setPendingTranscript(null);
                  if (chosen) {
                    void applyRecognizedTranscript(chosen);
                  }
                }}
                style={[styles.modalBtn, styles.modalBtnPrimary]}
              >
                <Text style={styles.modalBtnTextLight}>
                  {t.voice.voiceConfirmUseBtn}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1.5,
  },
  speakVariant: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  listenVariant: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondaryDark,
  },
  listeningState: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  errorState: {
    backgroundColor: COLORS.error,
    borderColor: COLORS.error,
  },
  activeState: {
    borderWidth: 2,
    borderColor: COLORS.secondaryDark,
  },
  disabled: {
    opacity: 0.6,
  },
  iconBadge: {
    marginRight: SPACING.sm,
  },
  label: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    textAlign: 'center',
    flexShrink: 1,
  },
  speakText: {
    color: COLORS.primaryDark,
  },
  listenText: {
    color: COLORS.textOnPrimary,
  },
  compactBtn: {
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
    paddingRight: 2,
    borderRadius: RADII.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compactListening: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xs,
  },
  compactError: {
    backgroundColor: COLORS.errorLight,
    paddingHorizontal: SPACING.xs,
  },
  ttsNotice: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warning,
    marginTop: 4,
    textAlign: 'center',
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 6,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.errorLight,
  },
  cancelBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '700',
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    marginTop: 4,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
  },
  modalTitle: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  modalPreview: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modalBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm,
  },
  modalBtnOutline: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  modalBtnPrimary: {
    backgroundColor: COLORS.secondary,
  },
  modalBtnTextDark: {
    ...TYPOGRAPHY.subheading,
    fontSize: 15,
    color: COLORS.primary,
  },
  modalBtnTextLight: {
    ...TYPOGRAPHY.subheading,
    fontSize: 15,
    color: COLORS.textOnPrimary,
  },
});
