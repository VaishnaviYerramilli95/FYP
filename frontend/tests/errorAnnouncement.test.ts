import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module from 'node:module';
import path from 'node:path';
import { TRANSLATIONS } from '../src/i18n/translations';
import { AppLanguage } from '../src/types';
import {
  createErrorAnnouncer,
  resolveLocalizedError,
  sanitizeErrorSpeechText,
} from '../src/utils/errorHelpers';
import {
  validateConfirmPin,
  validateMobileNumber,
  validatePin,
} from '../src/utils/validation';

interface SpeechCallRecord {
  text: string;
  locale: string;
}

const nodeModule = Module as unknown as {
  _load: (request: string, parent: unknown, isMain: boolean) => unknown;
};
const originalLoad = nodeModule._load;

async function runTests(): Promise<void> {
  let activeLanguage: AppLanguage = 'en';
  let currentTimeMs = 1000;
  let shouldThrowTts = false;
  const spokenEvents: Array<{
    text: string;
    language: AppLanguage;
    source: string;
  }> = [];

  const announcer = createErrorAnnouncer({
    getLanguage: () => activeLanguage,
    now: () => currentTimeMs,
    speak: async (text, language, options) => {
      if (shouldThrowTts) {
        throw new Error('Mock TTS device failure');
      }
      spokenEvents.push({
        text,
        language,
        source: options?.source || 'error',
      });
    },
  });

  const enLoginMsg = await announcer.announce(
    { status: 401, message: 'Invalid mobile number or PIN', isNetworkError: false },
    TRANSLATIONS.en.auth.loginFailedError
  );
  assert.equal(enLoginMsg, TRANSLATIONS.en.errors.invalidCredentials);
  assert.equal(spokenEvents.length, 1);
  assert.deepEqual(spokenEvents[0], {
    text: 'Incorrect mobile number or PIN. Please try again.',
    language: 'en',
    source: 'error',
  });

  const dupSameWindow = await announcer.announce(
    { status: 401, message: 'Invalid mobile number or PIN', isNetworkError: false },
    TRANSLATIONS.en.auth.loginFailedError
  );
  assert.equal(dupSameWindow, TRANSLATIONS.en.errors.invalidCredentials);
  assert.equal(spokenEvents.length, 1);

  currentTimeMs += 2000;
  await announcer.announce('invalidCredentials');
  assert.equal(spokenEvents.length, 2);

  activeLanguage = 'te';
  announcer.reset();
  const teLoginMsg = await announcer.announce(
    { status: 401, message: 'Invalid mobile number or PIN', isNetworkError: false },
    TRANSLATIONS.te.auth.loginFailedError
  );
  assert.equal(teLoginMsg, TRANSLATIONS.te.errors.invalidCredentials);
  assert.equal(spokenEvents.length, 3);
  assert.deepEqual(spokenEvents[2], {
    text: 'మొబైల్ నంబర్ లేదా పిన్ తప్పుగా ఉంది. దయచేసి మళ్ళీ ప్రయత్నించండి.',
    language: 'te',
    source: 'error',
  });

  activeLanguage = 'en';
  announcer.reset();
  const regMobileErrEn = validateMobileNumber('1234', TRANSLATIONS.en.validation);
  assert.ok(regMobileErrEn);
  const regSpokenEn = await announcer.announce(regMobileErrEn);
  assert.equal(regSpokenEn, TRANSLATIONS.en.validation.mobileDigits);

  const regPinMismatchEn = validateConfirmPin('1234', '9999', TRANSLATIONS.en.validation);
  assert.ok(regPinMismatchEn);
  await announcer.announce(regPinMismatchEn);

  activeLanguage = 'te';
  const regMobileErrTe = validateMobileNumber('', TRANSLATIONS.te.validation);
  assert.ok(regMobileErrTe);
  const regSpokenTe = await announcer.announce(regMobileErrTe);
  assert.equal(regSpokenTe, TRANSLATIONS.te.validation.mobileRequired);

  const regPinErrTe = validatePin('12', TRANSLATIONS.te.validation);
  assert.ok(regPinErrTe);
  const regPinSpokenTe = await announcer.announce(regPinErrTe);
  assert.equal(regPinSpokenTe, TRANSLATIONS.te.validation.pinInvalid);

  const netErrEn = resolveLocalizedError(
    { status: null, message: 'Unable to connect right now.', isNetworkError: true },
    'en'
  );
  assert.equal(netErrEn, 'Please check your internet connection.');
  const netErrTe = resolveLocalizedError(
    { status: null, message: 'Unable to connect right now.', isNetworkError: true },
    'te'
  );
  assert.equal(netErrTe, 'దయచేసి మీ ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేయండి.');

  assert.equal(
    resolveLocalizedError(
      { status: 400, message: 'Insufficient balance', isNetworkError: false },
      'en'
    ),
    'Your balance is insufficient.'
  );
  assert.equal(
    resolveLocalizedError(
      { status: 400, message: 'Insufficient balance', isNetworkError: false },
      'te'
    ),
    'మీ ఖాతాలో తగినంత బ్యాలెన్స్ లేదు.'
  );
  assert.equal(
    resolveLocalizedError(
      { status: 400, message: 'Cannot transfer money to the same account', isNetworkError: false },
      'te'
    ),
    TRANSLATIONS.te.errors.sameAccountTransfer
  );
  assert.equal(
    resolveLocalizedError(
      { status: 409, message: 'Mobile number is already registered', isNetworkError: false },
      'te'
    ),
    TRANSLATIONS.te.errors.mobileAlreadyRegistered
  );
  assert.equal(
    resolveLocalizedError(
      { status: 403, message: 'Only Current accounts can access this summary', isNetworkError: false },
      'te'
    ),
    TRANSLATIONS.te.errors.businessAccountRequired
  );
  assert.equal(
    resolveLocalizedError(
      { status: 400, message: 'Unmapped internal backend string', isNetworkError: false },
      'te',
      TRANSLATIONS.te.sendMoney.transferFailedError
    ),
    TRANSLATIONS.te.sendMoney.transferFailedError
  );

  activeLanguage = 'en';
  announcer.reset();
  await announcer.announce('networkError');
  const countBeforeSwitch = spokenEvents.length;
  activeLanguage = 'te';
  await announcer.announce('networkError');
  assert.equal(spokenEvents.length, countBeforeSwitch + 1);
  assert.equal(spokenEvents[spokenEvents.length - 1].language, 'te');
  assert.equal(
    spokenEvents[spokenEvents.length - 1].text,
    TRANSLATIONS.te.errors.networkError
  );

  shouldThrowTts = true;
  const fallbackResult = await announcer.announce('insufficientBalance', undefined, {
    force: true,
  });
  assert.equal(fallbackResult, TRANSLATIONS.te.errors.insufficientBalance);
  shouldThrowTts = false;

  const leakyInputs = [
    'Error at Login (https://192.168.1.40:8000/users/login) Bearer secret.jwt.token',
    'Invalid PIN: 1234 for account 99001100101234',
    'Traceback (most recent call last): MongoDB ServerSelectionTimeoutError',
    '{"detail":"stack trace"}',
  ];
  for (const leaky of leakyInputs) {
    const cleanEn = sanitizeErrorSpeechText(leaky, 'en');
    assert.equal(/1234|99001100101234|Bearer|https?:\/\/|192\.168|Traceback|MongoDB|\{"detail"/i.test(cleanEn), false);
    const cleanTe = sanitizeErrorSpeechText(leaky, 'te');
    assert.equal(/1234|99001100101234|Bearer|https?:\/\/|192\.168|Traceback|MongoDB|\{"detail"/i.test(cleanTe), false);
  }

  let mockedVoices: Array<{ language: string; name: string; identifier: string }> = [
    { language: 'en-IN', name: 'English India', identifier: 'en-in-1' },
    { language: 'te-IN', name: 'Telugu India', identifier: 'te-in-1' },
  ];
  const speechCalls: SpeechCallRecord[] = [];
  let stopCalls = 0;

  nodeModule._load = function mockedSpeechLoad(
    request: string,
    parent: unknown,
    isMain: boolean
  ): unknown {
    if (request === 'react-native') {
      return { Platform: { OS: 'android' } };
    }
    if (request === 'expo-speech') {
      return {
        getAvailableVoicesAsync: async () => mockedVoices,
        stop: async () => {
          stopCalls += 1;
        },
        speak: (
          text: string,
          opts?: {
            language?: string;
            onDone?: () => void;
          }
        ) => {
          speechCalls.push({
            text,
            locale: opts?.language || '',
          });
        },
      };
    }
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    const speechPath = require.resolve('../src/services/speech');
    delete require.cache[speechPath];
    const speechMod = require('../src/services/speech') as {
      speakText: (
        text: string,
        language: AppLanguage,
        options?: {
          source?: 'guidance' | 'error' | 'normal';
          interruptGuidance?: boolean;
        }
      ) => Promise<{ skippedDueToMissingVoice?: boolean }>;
      stopSpeech: () => Promise<void>;
    };

    await speechMod.speakText('Guidance step narration', 'en', {
      source: 'guidance',
    });
    assert.equal(speechCalls.length, 1);
    assert.equal(speechCalls[0].locale, 'en-IN');

    await speechMod.speakText('Background error', 'en', {
      source: 'error',
      interruptGuidance: false,
    });
    assert.equal(speechCalls.length, 1);

    await speechMod.stopSpeech();
    await speechMod.speakText('First error', 'en', { source: 'error' });
    await speechMod.speakText('Second error', 'te', { source: 'error' });
    assert.equal(speechCalls.length, 3);
    assert.equal(speechCalls[1].locale, 'en-IN');
    assert.equal(speechCalls[2].locale, 'te-IN');
    assert.ok(stopCalls >= 3);

    mockedVoices = [{ language: 'en-IN', name: 'English India', identifier: 'en-in-1' }];
    const missingTe = await speechMod.speakText('తెలుగు లోపం', 'te', { source: 'error' });
    assert.equal(missingTe.skippedDueToMissingVoice, true);
    assert.equal(speechCalls.length, 3);
  } finally {
    nodeModule._load = originalLoad;
  }

  const errorMessageSource = fs.readFileSync(
    path.resolve(__dirname, '..', '..', '..', 'src', 'components', 'ErrorMessage.tsx'),
    'utf8'
  );
  assert.match(errorMessageSource, /variant !== 'error'/);
  assert.match(errorMessageSource, /lastAnnouncedRef\.current === signature/);
  assert.match(errorMessageSource, /announceError/);

  console.log('ALL_ERROR_ANNOUNCEMENT_TESTS_PASSED');
}

void runTests().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
