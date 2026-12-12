import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  BarcodeScanningResult,
  CameraView,
  scanFromURLAsync,
  useCameraPermissions,
} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useLanguage } from '../../context/LanguageContext';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  DUPLICATE_SCAN_COOLDOWN_MS,
  parsePaymentQrPayload,
  ScanDedupState,
  shouldAcceptBarcodeScan,
} from './qrParser';

export const ScanQrScreen: React.FC<AppScreenProps<'ScanQR'>> = ({
  navigation,
}) => {
  const { t, speak } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraAvailable, setCameraAvailable] = useState<boolean>(true);
  const [mountError, setMountError] = useState<string | null>(null);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [isScanningPaused, setIsScanningPaused] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [payloadInput, setPayloadInput] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);

  const scanLockRef = useRef(false);
  const lastScannedRef = useRef<ScanDedupState | null>(null);

  useEffect(() => {
    let mounted = true;
    if (Platform.OS === 'web') {
      CameraView.isAvailableAsync()
        .then((available) => {
          if (mounted) {
            setCameraAvailable(available);
            if (!available) {
              setShowManualInput(true);
            }
          }
        })
        .catch(() => {
          if (mounted) {
            setCameraAvailable(false);
            setShowManualInput(true);
          }
        });
    }
    return () => {
      mounted = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      scanLockRef.current = false;
      setIsScanningPaused(false);
      setIsDecoding(false);
      setScanError(null);
      return () => {
        setTorchEnabled(false);
      };
    }, [])
  );

  const processQrPayload = useCallback(
    (rawPayload: string) => {
      setIsDecoding(true);
      setScanError(null);

      try {
        const result = parsePaymentQrPayload(rawPayload, t.qr.invalidQrError);
        if (!result.valid) {
          setScanError(result.reason);
          void speak(result.reason);
          return;
        }

        navigation.navigate('QrDetails', {
          recipient: result.recipient,
        });
      } finally {
        setIsDecoding(false);
      }
    },
    [navigation, speak, t.qr.invalidQrError]
  );

  const handleBarcodeScanned = useCallback(
    (event: BarcodeScanningResult) => {
      const raw = (event.data || '').trim();
      const now = Date.now();
      if (
        !shouldAcceptBarcodeScan(
          raw,
          now,
          lastScannedRef.current,
          scanLockRef.current || isScanningPaused || isDecoding,
          DUPLICATE_SCAN_COOLDOWN_MS
        )
      ) {
        return;
      }

      scanLockRef.current = true;
      lastScannedRef.current = { payload: raw, timestamp: now };
      setIsScanningPaused(true);
      processQrPayload(raw);
    },
    [isDecoding, isScanningPaused, processQrPayload]
  );

  const handleRetryScan = () => {
    scanLockRef.current = false;
    lastScannedRef.current = null;
    setIsScanningPaused(false);
    setScanError(null);
  };

  const handleRequestCameraPermission = async () => {
    setScanError(null);
    setMountError(null);
    try {
      const response = await requestPermission();
      if (!response.granted) {
        setScanError(t.qr.permissionDeniedActionHint);
      }
    } catch {
      setScanError(t.qr.permissionDeniedActionHint);
    }
  };

  const handleScanFromImage = async () => {
    setScanError(null);
    if (Platform.OS === 'web') {
      setScanError(t.qr.imageScanWebUnsupported);
      return;
    }

    try {
      const mediaPerm =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!mediaPerm.granted) {
        setScanError(t.qr.permissionDeniedActionHint);
        return;
      }

      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if (pickerResult.canceled || !pickerResult.assets?.[0]?.uri) {
        return;
      }

      setIsDecoding(true);
      const scanned = await scanFromURLAsync(pickerResult.assets[0].uri, [
        'qr',
      ]);
      if (!scanned || scanned.length === 0 || !scanned[0]?.data) {
        setIsDecoding(false);
        setScanError(t.qr.imageScanNoQrFound);
        void speak(t.qr.imageScanNoQrFound);
        return;
      }

      processQrPayload(scanned[0].data);
    } catch {
      setIsDecoding(false);
      setScanError(t.qr.imageScanNoQrFound);
    }
  };

  const isGranted = Boolean(permission?.granted);
  const isDenied = Boolean(permission && !permission.granted);

  const permissionStatusText = isGranted
    ? t.qr.permissionGranted
    : isDenied
      ? t.qr.permissionDenied
      : t.qr.permissionUndetermined;

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <Text style={styles.title}>{t.qr.screenTitle}</Text>
        <Text style={styles.description}>{t.qr.description}</Text>

        <VoiceActionButton
          mode="speak"
          label={t.qr.readInstructionsAloud}
          textToSpeak={`${t.qr.frameInstruction} ${t.qr.description}`}
          style={styles.buttonGap}
        />

        {/* Camera Scanner Viewport */}
        {!cameraAvailable || mountError ? (
          <View style={styles.unavailableBox}>
            <Ionicons
              name="videocam-off-outline"
              size={44}
              color={COLORS.warning}
            />
            <Text style={styles.unavailableText}>
              {mountError || t.qr.cameraUnavailable}
            </Text>
          </View>
        ) : !isGranted ? (
          <View style={styles.permissionBox}>
            <Ionicons
              name="camera-outline"
              size={44}
              color={COLORS.primaryDark}
              style={styles.centerIcon}
            />
            <Text style={styles.sectionTitle}>{t.qr.permissionTitle}</Text>
            <Text style={styles.permissionStatus}>{permissionStatusText}</Text>
            <PrimaryButton
              title={t.qr.requestPermissionBtn}
              iconName="camera-outline"
              onPress={() => void handleRequestCameraPermission()}
              variant="primary"
            />
          </View>
        ) : (
          <View style={styles.cameraWrapper}>
            <CameraView
              style={styles.cameraPreview}
              facing="back"
              enableTorch={torchEnabled}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={
                isScanningPaused ? undefined : handleBarcodeScanned
              }
              onMountError={(event) => {
                setMountError(event.message || t.qr.cameraUnavailable);
                setCameraAvailable(false);
                setShowManualInput(true);
              }}
            >
              <View style={styles.overlayBackdrop}>
                <View style={styles.scanFrame}>
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />
                </View>
                <Text style={styles.frameInstructionText}>
                  {t.qr.frameInstruction}
                </Text>
                <Text style={styles.frameSubtext}>
                  {t.qr.scannerHintSubtext}
                </Text>
              </View>
            </CameraView>

            <View style={styles.cameraControls}>
              <TouchableOpacity
                onPress={() => setTorchEnabled((prev) => !prev)}
                accessibilityRole="button"
                style={styles.controlChip}
              >
                <Ionicons
                  name={torchEnabled ? 'flashlight' : 'flashlight-outline'}
                  size={20}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.controlChipText}>
                  {torchEnabled ? t.qr.torchOffBtn : t.qr.torchOnBtn}
                </Text>
              </TouchableOpacity>

              {isScanningPaused ? (
                <TouchableOpacity
                  onPress={handleRetryScan}
                  accessibilityRole="button"
                  style={styles.controlChip}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={20}
                    color={COLORS.secondaryDark}
                  />
                  <Text style={styles.controlChipText}>
                    {t.qr.scanAgainBtn}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        )}

        {isDecoding ? <LoadingIndicator message={t.qr.decodingLoader} /> : null}

        <ErrorMessage message={scanError} variant="error" />

        {scanError ? (
          <PrimaryButton
            title={t.qr.scanAgainBtn}
            iconName="refresh-outline"
            onPress={handleRetryScan}
            variant="secondary"
            style={styles.buttonGap}
          />
        ) : null}

        <PrimaryButton
          title={t.qr.pickImageBtn}
          iconName="images-outline"
          onPress={() => void handleScanFromImage()}
          variant="outline"
          style={styles.buttonGap}
        />

        {/* Manual / Emulator UPI QR Validator using the exact same parser & QrDetails flow */}
        <TouchableOpacity
          onPress={() => setShowManualInput((prev) => !prev)}
          accessibilityRole="button"
          style={styles.toggleRow}
        >
          <Ionicons
            name={showManualInput ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={COLORS.primary}
          />
          <Text style={styles.toggleText}>{t.qr.manualInputToggle}</Text>
        </TouchableOpacity>

        {showManualInput ? (
          <View style={styles.manualBox}>
            <InputField
              label={t.qr.testPayloadLabel}
              placeholder={t.qr.testPayloadPlaceholder}
              value={payloadInput}
              onChangeText={(val) => {
                setPayloadInput(val);
                if (scanError) setScanError(null);
              }}
              autoCapitalize="none"
              leftIcon="qr-code-outline"
            />

            <PrimaryButton
              title={t.qr.parseQrButton}
              iconName="checkmark-circle-outline"
              onPress={() => processQrPayload(payloadInput)}
              variant="secondary"
              style={styles.buttonGap}
            />

            <View style={styles.sampleRow}>
              <PrimaryButton
                title={t.qr.sampleValidBtn}
                onPress={() => {
                  const sample =
                    'upi://pay?pa=vaishnavi@axl&pn=Vaishnavi&cu=INR&tn=Shop%20Payment';
                  setPayloadInput(sample);
                  processQrPayload(sample);
                }}
                variant="outline"
                style={styles.sampleBtn}
              />
              <PrimaryButton
                title={t.qr.sampleInvalidBtn}
                onPress={() => {
                  const bad = 'https://example.com/not-a-upi-qr';
                  setPayloadInput(bad);
                  processQrPayload(bad);
                }}
                variant="outline"
                style={styles.sampleBtn}
              />
            </View>
          </View>
        ) : null}

        <PrimaryButton
          title={t.qr.goToSendMoney}
          iconName="send-outline"
          onPress={() => navigation.navigate('SendMoney')}
          variant="primary"
          style={styles.buttonGap}
        />

        <PrimaryButton
          title={t.common.backToHome}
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
  title: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  permissionBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  centerIcon: {
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.primaryDark,
    marginBottom: 4,
    textAlign: 'center',
  },
  permissionStatus: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  unavailableBox: {
    backgroundColor: COLORS.warningLight,
    borderRadius: RADII.md,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.warning,
    marginBottom: SPACING.md,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  unavailableText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  cameraWrapper: {
    marginBottom: SPACING.md,
  },
  cameraPreview: {
    width: '100%',
    height: 310,
    borderRadius: RADII.lg,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  overlayBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  scanFrame: {
    width: 196,
    height: 196,
    position: 'relative',
    marginBottom: SPACING.md,
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: COLORS.textOnPrimary,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 6,
  },
  frameInstructionText: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.textOnPrimary,
    textAlign: 'center',
  },
  frameSubtext: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
    textAlign: 'center',
    marginTop: 4,
  },
  cameraControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  controlChip: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
  },
  controlChipText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  toggleText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
  },
  manualBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sampleRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  sampleBtn: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: SPACING.xs,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
