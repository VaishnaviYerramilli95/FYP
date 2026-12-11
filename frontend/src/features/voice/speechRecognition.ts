import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { isApiConfigured, voiceService } from '../../services/api';
import { ApiError, AppLanguage } from '../../types';

export interface SpeechRecognitionResult {
  success: boolean;
  transcript?: string;
  provider?: 'bhashini' | 'web-speech';
  errorCode?:
    | 'PERMISSION_DENIED'
    | 'UNAVAILABLE'
    | 'NO_SPEECH'
    | 'BACKEND_NOT_CONFIGURED'
    | 'OVERLAPPING_RECORDING'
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

const MIN_AUDIO_BYTES = 256;
let activeCaptureSession: SpeechCaptureSession | null = null;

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

async function isBhashiniProxyReady(): Promise<boolean> {
  if (!isApiConfigured()) {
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
 * Starts language-aware speech recognition:
 * 1. Prevents overlapping capture sessions.
 * 2. If backend BHASHINI proxy is configured, records audio and transcribes via POST /voice/asr.
 * 3. On Web when BHASHINI proxy is unavailable, uses browser Web Speech API (te-IN / en-IN).
 * 4. Otherwise returns an explicit availability/configuration error without fake transcripts.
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
  if (activeCaptureSession) {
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

  const bhashiniReady = await isBhashiniProxyReady();

  // Path A: Native mobile recording -> BHASHINI backend proxy
  if (Platform.OS !== 'web') {
    if (!bhashiniReady) {
      return {
        started: false,
        result: {
          success: false,
          errorCode: 'BACKEND_NOT_CONFIGURED',
          errorMessage:
            language === 'te'
              ? 'భాషిణి వాయిస్ గుర్తింపు అనుమతి/కీలు ఇంకా సిద్ధం కాలేదు. కీబోర్డ్ ద్వారా టైప్ చేయండి.'
              : 'BHASHINI speech credentials are pending approval/configuration. Please type using the keyboard.',
        },
      };
    }

    const permission = await Audio.requestPermissionsAsync();
    if (!permission.granted) {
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
    await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
    await recording.startAsync();
    options?.onStatusChange?.('listening');

    const session: SpeechCaptureSession = {
      async stopAndRecognize(): Promise<SpeechRecognitionResult> {
        try {
          options?.onStatusChange?.('processing');
          await recording.stopAndUnloadAsync();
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
          if (info.exists && typeof info.size === 'number' && info.size < MIN_AUDIO_BYTES) {
            return {
              success: false,
              errorCode: 'NO_SPEECH',
              errorMessage:
                language === 'te'
                  ? 'మాట లేదా ఆడియో చాలా చిన్నదిగా ఉంది. మళ్ళీ చెప్పండి.'
                  : 'Recording was empty or silent. Please try speaking again.',
            };
          }

          const audioBase64 = await FileSystem.readAsStringAsync(uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          const resp = await voiceService.transcribeSpeech({
            audio_base64: audioBase64,
            language,
            audio_format: 'm4a',
            sampling_rate: 16000,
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
          activeCaptureSession = null;
        }
      },
      async cancel() {
        try {
          await recording.stopAndUnloadAsync();
        } catch {
          // Ignore cleanup errors.
        } finally {
          activeCaptureSession = null;
        }
      },
    };

    activeCaptureSession = session;
    return { started: true, session };
  }

  // Path B: Web MediaRecorder -> BHASHINI backend proxy (when configured)
  if (
    bhashiniReady &&
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined'
  ) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      recorder.start();
      options?.onStatusChange?.('listening');

      const session: SpeechCaptureSession = {
        stopAndRecognize(): Promise<SpeechRecognitionResult> {
          return new Promise((resolve) => {
            options?.onStatusChange?.('processing');
            recorder.onstop = async () => {
              stream.getTracks().forEach((track) => track.stop());
              try {
                const blob = new Blob(chunks, {
                  type: recorder.mimeType || 'audio/webm',
                });
                if (blob.size < MIN_AUDIO_BYTES) {
                  resolve({
                    success: false,
                    errorCode: 'NO_SPEECH',
                    errorMessage:
                      language === 'te'
                        ? 'ఆడియో ఖాళీగా ఉంది. మళ్ళీ చెప్పండి.'
                        : 'No audio captured. Please speak clearly and try again.',
                  });
                  return;
                }
                const base64 = await blobToBase64(blob);
                const resp = await voiceService.transcribeSpeech({
                  audio_base64: base64,
                  language,
                  audio_format: 'webm',
                  sampling_rate: 16000,
                });
                if (!resp.transcript.trim()) {
                  resolve({
                    success: false,
                    errorCode: 'NO_SPEECH',
                    errorMessage:
                      language === 'te'
                        ? 'మాట స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.'
                        : 'No clear speech was detected. Please try again.',
                  });
                  return;
                }
                resolve({
                  success: true,
                  transcript: resp.transcript.trim(),
                  provider: 'bhashini',
                });
              } catch (err) {
                resolve(mapApiAsrError(err as ApiError, language));
              } finally {
                activeCaptureSession = null;
              }
            };
            recorder.stop();
          });
        },
        async cancel() {
          try {
            if (recorder.state !== 'inactive') {
              recorder.stop();
            }
          } finally {
            stream.getTracks().forEach((track) => track.stop());
            activeCaptureSession = null;
          }
        },
      };

      activeCaptureSession = session;
      return { started: true, session };
    } catch {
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
      activeCaptureSession = null;
      if (!resolveStop) return;
      const done = resolveStop;
      resolveStop = null;
      if (latestError === 'not-allowed' || latestError === 'service-not-allowed') {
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
          activeCaptureSession = null;
        }
      },
    };

    activeCaptureSession = session;
    return { started: true, session };
  }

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
}
