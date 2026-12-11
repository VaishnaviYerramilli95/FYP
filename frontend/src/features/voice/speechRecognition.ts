import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { isApiConfigured, voiceService } from '../../services/api';
import { ApiError, AppLanguage } from '../../types';
import { getAuthToken } from '../../utils/tokenStorage';

export interface SpeechRecognitionResult {
  success: boolean;
  transcript?: string;
  provider?: 'bhashini' | 'web-speech';
  errorCode?:
    | 'PERMISSION_DENIED'
    | 'AUTH_REQUIRED'
    | 'UNAVAILABLE'
    | 'NO_SPEECH'
    | 'BACKEND_NOT_CONFIGURED'
    | 'OVERLAPPING_RECORDING'
    | 'PAYLOAD_TOO_LARGE'
    | 'RATE_LIMITED'
    | 'TIMEOUT'
    | 'NETWORK_ERROR'
    | 'RECOGNITION_FAILED';
  errorMessage?: string;
}

export interface SpeechCaptureSession {
  stopAndRecognize: () => Promise<SpeechRecognitionResult>;
  cancel: () => Promise<void>;
}

interface WebSpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SupportedAudioFormat = 'wav' | 'webm' | 'm4a' | 'mp3' | 'ogg';

const MIN_AUDIO_BYTES = 256;
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

/**
 * Explicit ASR-targeted recording preset:
 * - Android: 16 kHz mono AAC inside MPEG-4 (.m4a)
 * - iOS: 16 kHz mono 16-bit Linear PCM (.wav)
 * Falls back to Expo's HIGH_QUALITY preset (44.1 kHz .m4a) if a device rejects custom options.
 */
export const SPEECH_ASR_RECORDING_OPTIONS: Audio.RecordingOptions = {
  isMeteringEnabled: false,
  android: {
    extension: '.m4a',
    outputFormat: Audio.AndroidOutputFormat.MPEG_4,
    audioEncoder: Audio.AndroidAudioEncoder.AAC,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
  },
  ios: {
    extension: '.wav',
    outputFormat: Audio.IOSOutputFormat.LINEARPCM,
    audioQuality: Audio.IOSAudioQuality.HIGH,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: 'audio/webm',
    bitsPerSecond: 64000,
  },
};

// Synchronous atomic capture lock acquired before any async permission/network step.
let captureLockAcquired = false;
let activeCaptureSession: SpeechCaptureSession | null = null;

export function isVoiceCaptureActive(): boolean {
  return captureLockAcquired || activeCaptureSession !== null;
}

export function resetVoiceCaptureLockForTests(): void {
  captureLockAcquired = false;
  activeCaptureSession = null;
}

function releaseCaptureLock(): void {
  captureLockAcquired = false;
  activeCaptureSession = null;
}

function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore individual track stop failures.
      }
    });
  } catch {
    // Ignore stream track iteration errors.
  }
}

async function cleanupNativeRecording(
  recording: Audio.Recording,
  skipStopUnload = false
): Promise<void> {
  if (!skipStopUnload) {
    try {
      await recording.stopAndUnloadAsync();
    } catch {
      // Ignore if already unloaded or never started.
    }
  }
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    });
  } catch {
    // Ignore audio mode reset errors.
  }
}

function getWebSpeechConstructor(): (new () => WebSpeechRecognitionLike) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: new () => WebSpeechRecognitionLike;
    webkitSpeechRecognition?: new () => WebSpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function pickSupportedWebMimeType(): string | undefined {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof MediaRecorder.isTypeSupported !== 'function'
  ) {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/mp4',
  ];
  return candidates.find((mime) => MediaRecorder.isTypeSupported(mime));
}

export function mapMimeTypeToAudioFormat(mimeType?: string): SupportedAudioFormat {
  const lower = (mimeType || '').toLowerCase();
  if (lower.includes('wav')) return 'wav';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('mp4') || lower.includes('m4a') || lower.includes('aac')) {
    return 'm4a';
  }
  if (lower.includes('mpeg') || lower.includes('mp3')) return 'mp3';
  return 'webm';
}

function detectWebStreamSampleRate(stream: MediaStream): number {
  const track = stream.getAudioTracks?.()[0];
  const trackRate = track?.getSettings?.()?.sampleRate;
  if (typeof trackRate === 'number' && trackRate >= 8000 && trackRate <= 48000) {
    return Math.round(trackRate);
  }
  if (typeof window !== 'undefined') {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      try {
        const ctx = new AudioCtx();
        const rate = ctx.sampleRate;
        void ctx.close();
        if (rate >= 8000 && rate <= 48000) {
          return Math.round(rate);
        }
      } catch {
        // Ignore AudioContext query failure; use standard 48000 Hz browser default.
      }
    }
  }
  return 48000;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio recording.'));
    reader.readAsDataURL(blob);
  });
}

function mapApiAsrError(err: ApiError, language: AppLanguage): SpeechRecognitionResult {
  if (err.isNetworkError) {
    return {
      success: false,
      errorCode: 'NETWORK_ERROR',
      errorMessage:
        language === 'te'
          ? 'వాయిస్ సర్వర్‌కు నెట్‌వర్క్ కనెక్షన్ లేదు. దయచేసి ఇంటర్నెట్ తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.'
          : 'Network error while reaching the speech server. Please check your connection and retry.',
    };
  }
  if (err.status === 401 || err.status === 403) {
    return {
      success: false,
      errorCode: 'AUTH_REQUIRED',
      errorMessage:
        language === 'te'
          ? 'సర్వర్ వాయిస్ గుర్తింపు ఉపయోగించడానికి ముందుగా లాగిన్ అవ్వండి.'
          : 'Please sign in first to use authenticated server speech recognition.',
    };
  }
  if (err.status === 413) {
    return {
      success: false,
      errorCode: 'PAYLOAD_TOO_LARGE',
      errorMessage:
        language === 'te'
          ? 'ఆడియో రికార్డింగ్ పరిమాణం ఎక్కువగా ఉంది (గరిష్టం 5 MB). చిన్న మాటతో మళ్ళీ ప్రయత్నించండి.'
          : 'Audio recording exceeds the 5 MB limit. Please record a shorter phrase.',
    };
  }
  if (err.status === 429) {
    return {
      success: false,
      errorCode: 'RATE_LIMITED',
      errorMessage:
        language === 'te'
          ? 'చాలా ఎక్కువ వాయిస్ అభ్యర్థనలు పంపబడ్డాయి. కొద్దిసేపు ఆగి మళ్ళీ ప్రయత్నించండి.'
          : 'Too many voice requests. Please wait a moment before trying again.',
    };
  }
  if (err.status === 504) {
    return {
      success: false,
      errorCode: 'TIMEOUT',
      errorMessage:
        language === 'te'
          ? 'వాయిస్ గుర్తింపు సమయం ముగిసింది. దయచేసి మళ్ళీ ప్రయత్నించండి.'
          : 'Speech recognition request timed out. Please try again.',
    };
  }
  if (err.status === 503) {
    return {
      success: false,
      errorCode: 'BACKEND_NOT_CONFIGURED',
      errorMessage:
        language === 'te'
          ? 'భాషిణి వాయిస్ గుర్తింపు అనుమతి/కీలు ఇంకా బ్యాకెండ్‌లో లేవు. కీబోర్డ్ ఉపయోగించండి.'
          : 'BHASHINI ASR credentials are not configured on the backend yet. Please use the keyboard.',
    };
  }
  return {
    success: false,
    errorCode: 'RECOGNITION_FAILED',
    errorMessage:
      err.message ||
      (language === 'te'
        ? 'వాయిస్ గుర్తింపు విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.'
        : 'Speech recognition failed. Please try again.'),
  };
}

async function canUseAuthenticatedBhashiniProxy(): Promise<boolean> {
  if (!isApiConfigured()) {
    return false;
  }
  const token = await getAuthToken();
  if (!token) {
    return false;
  }
  try {
    const status = await voiceService.getStatus();
    return Boolean(status.configured);
  } catch {
    return false;
  }
}

/**
 * Starts language-aware speech recognition with atomic overlap protection:
 * 1. Synchronously acquires capture lock before any async calls.
 * 2. When authenticated and backend BHASHINI proxy is configured, captures audio
 *    with accurate container format & sample rate and sends to POST /voice/asr.
 * 3. On Web when BHASHINI proxy is unavailable or unauthenticated, uses Web Speech API (te-IN / en-IN).
 * 4. Guarantees mic stream cleanup and lock release across success, error, cancel, and unmount.
 */
export async function startSpeechCapture(
  language: AppLanguage,
  options?: {
    onStatusChange?: (phase: 'listening' | 'processing') => void;
  }
): Promise<
  | { started: true; session: SpeechCaptureSession }
  | { started: false; result: SpeechRecognitionResult }
> {
  if (captureLockAcquired || activeCaptureSession) {
    return {
      started: false,
      result: {
        success: false,
        errorCode: 'OVERLAPPING_RECORDING',
        errorMessage:
          language === 'te'
            ? 'మరొక వాయిస్ రికార్డింగ్ ఇప్పటికే నడుస్తోంది. ముందుగా దానిని ఆపండి.'
            : 'Another voice recording is already active. Please stop or cancel it first.',
      },
    };
  }

  // Acquire synchronous lock immediately before any await.
  captureLockAcquired = true;

  try {
    const bhashiniReady = await canUseAuthenticatedBhashiniProxy();

    // Path A: Native mobile recording -> authenticated BHASHINI backend proxy
    if (Platform.OS !== 'web') {
      if (!bhashiniReady) {
        const hasToken = Boolean(await getAuthToken());
        releaseCaptureLock();
        return {
          started: false,
          result: {
            success: false,
            errorCode: hasToken ? 'BACKEND_NOT_CONFIGURED' : 'AUTH_REQUIRED',
            errorMessage: !hasToken
              ? language === 'te'
                ? 'భాషిణి వాయిస్ గుర్తింపు ఉపయోగించడానికి ముందుగా లాగిన్ అవ్వండి. ప్రస్తుతానికి కీబోర్డ్ ద్వారా టైప్ చేయండి.'
                : 'Sign in first to use BHASHINI server speech recognition. Use the keyboard for login/registration.'
              : language === 'te'
                ? 'భాషిణి వాయిస్ గుర్తింపు అనుమతి/కీలు ఇంకా సిద్ధం కాలేదు. కీబోర్డ్ ద్వారా టైప్ చేయండి.'
                : 'BHASHINI speech credentials are pending approval/configuration. Please type using the keyboard.',
          },
        };
      }

      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        releaseCaptureLock();
        return {
          started: false,
          result: {
            success: false,
            errorCode: 'PERMISSION_DENIED',
            errorMessage:
              language === 'te'
                ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి.'
                : 'Microphone permission was denied. Please grant microphone access to use voice input.',
          },
        };
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      let capturedFormat: SupportedAudioFormat =
        Platform.OS === 'ios' ? 'wav' : 'm4a';
      let capturedSampleRate = 16000;

      try {
        try {
          await recording.prepareToRecordAsync(SPEECH_ASR_RECORDING_OPTIONS);
        } catch {
          await recording.prepareToRecordAsync(
            Audio.RecordingOptionsPresets.HIGH_QUALITY
          );
          capturedFormat = 'm4a';
          capturedSampleRate = 44100;
        }

        await recording.startAsync();
      } catch {
        await cleanupNativeRecording(recording);
        releaseCaptureLock();
        return {
          started: false,
          result: {
            success: false,
            errorCode: 'RECOGNITION_FAILED',
            errorMessage:
              language === 'te'
                ? 'మైక్రోఫోన్ రికార్డింగ్ ప్రారంభించలేకపోయాము.'
                : 'Unable to start microphone recording.',
          },
        };
      }

      options?.onStatusChange?.('listening');

      let nativeCleanedUp = false;
      const session: SpeechCaptureSession = {
        async stopAndRecognize(): Promise<SpeechRecognitionResult> {
          try {
            options?.onStatusChange?.('processing');
            await recording.stopAndUnloadAsync();
            await cleanupNativeRecording(recording, true);
            nativeCleanedUp = true;

            const uri = recording.getURI();
            if (!uri) {
              return {
                success: false,
                errorCode: 'NO_SPEECH',
                errorMessage:
                  language === 'te'
                    ? 'ఆడియో రికార్డింగ్ ఖాళీగా ఉంది. మళ్ళీ చెప్పండి.'
                    : 'Audio recording is empty. Please try speaking again.',
              };
            }
            const info = await FileSystem.getInfoAsync(uri);
            if (info.exists && typeof info.size === 'number') {
              if (info.size < MIN_AUDIO_BYTES) {
                return {
                  success: false,
                  errorCode: 'NO_SPEECH',
                  errorMessage:
                    language === 'te'
                      ? 'మాట లేదా ఆడియో చాలా చిన్నదిగా ఉంది. మళ్ళీ చెప్పండి.'
                      : 'Recording was empty or silent. Please try speaking again.',
                };
              }
              if (info.size > MAX_AUDIO_BYTES) {
                return {
                  success: false,
                  errorCode: 'PAYLOAD_TOO_LARGE',
                  errorMessage:
                    language === 'te'
                      ? 'ఆడియో రికార్డింగ్ పరిమాణం 5 MB కంటే ఎక్కువగా ఉంది.'
                      : 'Audio recording exceeds the 5 MB limit.',
                };
              }
            }

            const audioBase64 = await FileSystem.readAsStringAsync(uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            const resp = await voiceService.transcribeSpeech({
              audio_base64: audioBase64,
              language,
              audio_format: capturedFormat,
              sampling_rate: capturedSampleRate,
            });
            if (!resp.transcript.trim()) {
              return {
                success: false,
                errorCode: 'NO_SPEECH',
                errorMessage:
                  language === 'te'
                    ? 'మాట స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.'
                    : 'No clear speech was detected. Please try again.',
              };
            }
            return {
              success: true,
              transcript: resp.transcript.trim(),
              provider: 'bhashini',
            };
          } catch (err) {
            return mapApiAsrError(err as ApiError, language);
          } finally {
            if (!nativeCleanedUp) {
              await cleanupNativeRecording(recording);
              nativeCleanedUp = true;
            }
            releaseCaptureLock();
          }
        },
        async cancel() {
          try {
            if (!nativeCleanedUp) {
              await cleanupNativeRecording(recording);
              nativeCleanedUp = true;
            }
          } finally {
            releaseCaptureLock();
          }
        },
      };

      activeCaptureSession = session;
      return { started: true, session };
    }

    // Path B: Web MediaRecorder -> authenticated BHASHINI backend proxy (when configured)
    if (
      bhashiniReady &&
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined'
    ) {
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const preferredMime = pickSupportedWebMimeType();
        const recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);
        const actualMime = recorder.mimeType || preferredMime || 'audio/webm';
        const actualFormat = mapMimeTypeToAudioFormat(actualMime);
        const actualSampleRate = detectWebStreamSampleRate(stream);

        const chunks: Blob[] = [];
        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunks.push(event.data);
          }
        };
        recorder.start();
        options?.onStatusChange?.('listening');

        const activeStream = stream;
        let settled = false;

        const session: SpeechCaptureSession = {
          stopAndRecognize(): Promise<SpeechRecognitionResult> {
            return new Promise((resolve) => {
              if (settled) {
                stopMediaStream(activeStream);
                releaseCaptureLock();
                resolve({
                  success: false,
                  errorCode: 'RECOGNITION_FAILED',
                  errorMessage:
                    language === 'te'
                      ? 'రికార్డింగ్ ఇప్పటికే పూర్తయింది.'
                      : 'Recording session already finished.',
                });
                return;
              }

              options?.onStatusChange?.('processing');

              const finishWith = (result: SpeechRecognitionResult) => {
                if (settled) return;
                settled = true;
                stopMediaStream(activeStream);
                releaseCaptureLock();
                resolve(result);
              };

              recorder.onerror = () => {
                finishWith({
                  success: false,
                  errorCode: 'RECOGNITION_FAILED',
                  errorMessage:
                    language === 'te'
                      ? 'మైక్రోఫోన్ రికార్డింగ్‌లో లోపం ఏర్పడింది.'
                      : 'An error occurred during microphone recording.',
                });
              };

              recorder.onstop = async () => {
                stopMediaStream(activeStream);
                try {
                  const blob = new Blob(chunks, { type: actualMime });
                  if (blob.size < MIN_AUDIO_BYTES) {
                    finishWith({
                      success: false,
                      errorCode: 'NO_SPEECH',
                      errorMessage:
                        language === 'te'
                          ? 'ఆడియో ఖాళీగా ఉంది. మళ్ళీ చెప్పండి.'
                          : 'No audio captured. Please speak clearly and try again.',
                    });
                    return;
                  }
                  if (blob.size > MAX_AUDIO_BYTES) {
                    finishWith({
                      success: false,
                      errorCode: 'PAYLOAD_TOO_LARGE',
                      errorMessage:
                        language === 'te'
                          ? 'ఆడియో పరిమాణం 5 MB కంటే ఎక్కువగా ఉంది.'
                          : 'Audio recording exceeds the 5 MB limit.',
                    });
                    return;
                  }
                  const base64 = await blobToBase64(blob);
                  const resp = await voiceService.transcribeSpeech({
                    audio_base64: base64,
                    language,
                    audio_format: actualFormat,
                    sampling_rate: actualSampleRate,
                  });
                  if (!resp.transcript.trim()) {
                    finishWith({
                      success: false,
                      errorCode: 'NO_SPEECH',
                      errorMessage:
                        language === 'te'
                          ? 'మాట స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.'
                          : 'No clear speech was detected. Please try again.',
                    });
                    return;
                  }
                  finishWith({
                    success: true,
                    transcript: resp.transcript.trim(),
                    provider: 'bhashini',
                  });
                } catch (err) {
                  finishWith(mapApiAsrError(err as ApiError, language));
                }
              };

              if (recorder.state === 'inactive') {
                finishWith({
                  success: false,
                  errorCode: 'NO_SPEECH',
                  errorMessage:
                    language === 'te'
                      ? 'మైక్రోఫోన్ రికార్డింగ్ ఆగిపోయింది.'
                      : 'Microphone recording is no longer active.',
                });
                return;
              }

              try {
                recorder.stop();
              } catch {
                finishWith({
                  success: false,
                  errorCode: 'RECOGNITION_FAILED',
                  errorMessage:
                    language === 'te'
                      ? 'మైక్రోఫోన్ రికార్డింగ్ ఆపలేకపోయాము.'
                      : 'Unable to stop microphone recording.',
                });
              }
            });
          },
          async cancel() {
            settled = true;
            try {
              if (recorder.state !== 'inactive') {
                recorder.stop();
              }
            } catch {
              // Ignore recorder stop errors on cancel.
            } finally {
              stopMediaStream(activeStream);
              releaseCaptureLock();
            }
          },
        };

        activeCaptureSession = session;
        return { started: true, session };
      } catch {
        stopMediaStream(stream);
        // Fall through to Web Speech API or permission error.
      }
    }

    // Path C: Web Speech API fallback in supported browsers (te-IN / en-IN)
    const WebSpeechCtor = getWebSpeechConstructor();
    if (WebSpeechCtor) {
      const recognition = new WebSpeechCtor();
      recognition.lang = language === 'te' ? 'te-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      let latestTranscript = '';
      let latestError: string | null = null;
      let ended = false;
      let resolveStop: ((res: SpeechRecognitionResult) => void) | null = null;

      const finalize = () => {
        releaseCaptureLock();
        if (!resolveStop) return;
        const done = resolveStop;
        resolveStop = null;
        if (
          latestError === 'not-allowed' ||
          latestError === 'service-not-allowed'
        ) {
          done({
            success: false,
            errorCode: 'PERMISSION_DENIED',
            errorMessage:
              language === 'te'
                ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది.'
                : 'Microphone permission was denied.',
          });
          return;
        }
        if (latestError === 'network') {
          done({
            success: false,
            errorCode: 'NETWORK_ERROR',
            errorMessage:
              language === 'te'
                ? 'వాయిస్ గుర్తింపు కోసం నెట్‌వర్క్ అందుబాటులో లేదు.'
                : 'Network unavailable for browser speech recognition.',
          });
          return;
        }
        if (!latestTranscript.trim()) {
          done({
            success: false,
            errorCode: 'NO_SPEECH',
            errorMessage:
              language === 'te'
                ? 'మాట వినిపించలేదు. మళ్ళీ ప్రయత్నించండి.'
                : 'No speech detected. Please try again.',
          });
          return;
        }
        done({
          success: true,
          transcript: latestTranscript.trim(),
          provider: 'web-speech',
        });
      };

      recognition.onresult = (event) => {
        const first = event.results?.[0]?.[0]?.transcript;
        if (first) {
          latestTranscript = first;
        }
      };
      recognition.onerror = (event) => {
        latestError = event.error;
      };
      recognition.onend = () => {
        ended = true;
        finalize();
      };

      try {
        recognition.start();
        options?.onStatusChange?.('listening');
      } catch {
        releaseCaptureLock();
        return {
          started: false,
          result: {
            success: false,
            errorCode: 'RECOGNITION_FAILED',
            errorMessage:
              language === 'te'
                ? 'వాయిస్ గుర్తింపు ప్రారంభం కాలేదు.'
                : 'Could not start browser speech recognition.',
          },
        };
      }

      const session: SpeechCaptureSession = {
        stopAndRecognize(): Promise<SpeechRecognitionResult> {
          return new Promise((resolve) => {
            options?.onStatusChange?.('processing');
            if (ended) {
              resolveStop = resolve;
              finalize();
              return;
            }
            resolveStop = resolve;
            try {
              recognition.stop();
            } catch {
              finalize();
            }
          });
        },
        async cancel() {
          try {
            recognition.abort();
          } catch {
            // Ignore abort error.
          } finally {
            releaseCaptureLock();
          }
        },
      };

      activeCaptureSession = session;
      return { started: true, session };
    }

    releaseCaptureLock();
    return {
      started: false,
      result: {
        success: false,
        errorCode: bhashiniReady ? 'PERMISSION_DENIED' : 'UNAVAILABLE',
        errorMessage:
          language === 'te'
            ? 'ఈ పరికరంలో లైవ్ వాయిస్ గుర్తింపు లేదా భాషిణి కీలు అందుబాటులో లేవు. దయచేసి కీబోర్డ్ ద్వారా టైప్ చేయండి.'
            : 'Live speech recognition or BHASHINI credentials are unavailable here. Please type using the keyboard.',
      },
    };
  } catch {
    releaseCaptureLock();
    return {
      started: false,
      result: {
        success: false,
        errorCode: 'RECOGNITION_FAILED',
        errorMessage:
          language === 'te'
            ? 'వాయిస్ రికార్డింగ్ ప్రారంభించలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.'
            : 'Could not start microphone recording. Please try again.',
      },
    };
  }
}
