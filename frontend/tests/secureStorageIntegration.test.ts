import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module from 'node:module';
import path from 'node:path';

interface MockState {
  os: 'android' | 'ios' | 'web';
  failSet: boolean;
  failGet: boolean;
  failDelete: boolean;
  bioAvailable: boolean;
  bioEnrolled: boolean;
  bioPromptSuccess: boolean;
  setCalls: Array<{ key: string; value: unknown }>;
  deleteCalls: string[];
}

interface TokenStorageModule {
  saveAuthToken: (token: string) => Promise<void>;
  getAuthToken: () => Promise<string | null>;
  clearAuthToken: () => Promise<void>;
}

interface BiometricsModule {
  authenticateWithBiometrics: (
    promptMessage: string,
    cancelLabel: string
  ) => Promise<{ success: boolean; error?: string }>;
  saveBiometricCredential: (phone: string, biometricToken: string) => Promise<void>;
  getBiometricCredential: () => Promise<{ phone: string; biometricToken: string } | null>;
  clearBiometricCredential: () => Promise<void>;
}

interface ApiModule {
  normalizeApiError: (error: unknown) => {
    status: number | null;
    message: string;
    isNetworkError: boolean;
  };
}

const mockStore = new Map<string, string>();
const mockState: MockState = {
  os: 'android',
  failSet: false,
  failGet: false,
  failDelete: false,
  bioAvailable: true,
  bioEnrolled: true,
  bioPromptSuccess: true,
  setCalls: [],
  deleteCalls: [],
};

const nodeModule = Module as unknown as {
  _load: (request: string, parent: unknown, isMain: boolean) => unknown;
};
const originalLoad = nodeModule._load;

nodeModule._load = function mockedLoad(
  request: string,
  parent: unknown,
  isMain: boolean
): unknown {
  if (request === 'react-native') {
    return {
      Platform: {
        get OS() {
          return mockState.os;
        },
      },
    };
  }
  if (request === 'expo-secure-store') {
    return {
      setItemAsync: async (key: string, value: string): Promise<void> => {
        if (typeof value !== 'string') {
          throw new Error(
            'Invalid value provided to SecureStore. Values must be strings; consider JSON-encoding your values if they are serializable.'
          );
        }
        mockState.setCalls.push({ key, value });
        if (mockState.failSet) {
          throw new Error('SecureStore mocked native write failure');
        }
        mockStore.set(key, value);
      },
      getItemAsync: async (key: string): Promise<string | null> => {
        if (mockState.failGet) {
          throw new Error('SecureStore mocked native read failure');
        }
        return mockStore.has(key) ? (mockStore.get(key) as string) : null;
      },
      deleteItemAsync: async (key: string): Promise<void> => {
        mockState.deleteCalls.push(key);
        if (mockState.failDelete) {
          throw new Error('SecureStore mocked native delete failure');
        }
        mockStore.delete(key);
      },
    };
  }
  if (request === 'expo-local-authentication') {
    return {
      AuthenticationType: {
        FINGERPRINT: 1,
        FACIAL_RECOGNITION: 2,
      },
      hasHardwareAsync: async (): Promise<boolean> => mockState.bioAvailable,
      isEnrolledAsync: async (): Promise<boolean> => mockState.bioEnrolled,
      supportedAuthenticationTypesAsync: async (): Promise<number[]> => [1],
      authenticateAsync: async (): Promise<{ success: boolean; error?: string }> =>
        mockState.bioPromptSuccess
          ? { success: true }
          : { success: false, error: 'user_cancel' },
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

function loadFreshTokenStorage(): TokenStorageModule {
  const resolved = require.resolve('../src/utils/tokenStorage');
  delete require.cache[resolved];
  return require('../src/utils/tokenStorage') as TokenStorageModule;
}

function loadFreshBiometrics(): BiometricsModule {
  const resolved = require.resolve('../src/services/biometrics');
  delete require.cache[resolved];
  return require('../src/services/biometrics') as BiometricsModule;
}

function loadApiModule(): ApiModule {
  return require('../src/services/api') as ApiModule;
}

async function runTests(): Promise<void> {
  try {
    let tokenStorage = loadFreshTokenStorage();

    await tokenStorage.saveAuthToken('  jwt.header.payload  ');
    assert.equal(mockStore.get('swarpay_access_token'), 'jwt.header.payload');
    assert.equal(await tokenStorage.getAuthToken(), 'jwt.header.payload');

    const callCountBeforeInvalid = mockState.setCalls.length;
    for (const invalidValue of [
      undefined,
      null,
      '',
      '   ',
      12345,
      true,
      { access_token: 'abc' },
      ['abc'],
    ]) {
      await assert.rejects(
        () => tokenStorage.saveAuthToken(invalidValue as unknown as string),
        (err: unknown) =>
          err instanceof Error &&
          err.message === 'Authentication session could not be saved.' &&
          !/SecureStore|Values must be strings/i.test(err.message)
      );
    }
    assert.equal(mockState.setCalls.length, callCountBeforeInvalid);

    tokenStorage = loadFreshTokenStorage();
    assert.equal(await tokenStorage.getAuthToken(), 'jwt.header.payload');

    mockStore.delete('swarpay_access_token');
    tokenStorage = loadFreshTokenStorage();
    assert.equal(await tokenStorage.getAuthToken(), null);

    mockStore.set('swarpay_access_token', '{corrupt-token-json');
    tokenStorage = loadFreshTokenStorage();
    assert.equal(await tokenStorage.getAuthToken(), null);

    mockStore.set('swarpay_access_token', '   ');
    tokenStorage = loadFreshTokenStorage();
    assert.equal(await tokenStorage.getAuthToken(), null);

    mockStore.set('swarpay_access_token', JSON.stringify({ wrongField: 'abc' }));
    tokenStorage = loadFreshTokenStorage();
    assert.equal(await tokenStorage.getAuthToken(), null);

    mockStore.set('swarpay_access_token', JSON.stringify({ accessToken: 'encoded.jwt.ok' }));
    tokenStorage = loadFreshTokenStorage();
    assert.equal(await tokenStorage.getAuthToken(), 'encoded.jwt.ok');

    await tokenStorage.clearAuthToken();
    assert.equal(mockStore.has('swarpay_access_token'), false);
    assert.equal(await tokenStorage.getAuthToken(), null);

    mockState.failSet = true;
    await assert.rejects(
      () => tokenStorage.saveAuthToken('valid.token.failwrite'),
      (err: unknown) =>
        err instanceof Error &&
        err.message === 'Authentication session could not be saved.' &&
        !/native write failure/i.test(err.message)
    );
    assert.equal(await tokenStorage.getAuthToken(), null);
    mockState.failSet = false;

    mockStore.set('swarpay_access_token', 'persisted.token');
    tokenStorage = loadFreshTokenStorage();
    mockState.failGet = true;
    assert.equal(await tokenStorage.getAuthToken(), null);
    mockState.failGet = false;

    mockState.failDelete = true;
    await tokenStorage.clearAuthToken();
    assert.equal(await tokenStorage.getAuthToken(), 'persisted.token');
    mockState.failDelete = false;
    await tokenStorage.clearAuthToken();
    assert.equal(await tokenStorage.getAuthToken(), null);

    mockStore.clear();
    mockState.setCalls = [];
    mockState.deleteCalls = [];
    const biometrics = loadFreshBiometrics();

    mockStore.set('swarpay_bio_phone', 'old_phone');
    mockStore.set('swarpay_bio_token', 'old_token');

    await biometrics.saveBiometricCredential('9876543210', 'bio_tok_server_123');
    const rawStoredBio = mockStore.get('swarpay_bio_credential');
    assert.equal(typeof rawStoredBio, 'string');
    const parsedStoredBio = JSON.parse(rawStoredBio as string) as Record<string, unknown>;
    assert.deepEqual(parsedStoredBio, {
      phone: '9876543210',
      biometricToken: 'bio_tok_server_123',
    });
    assert.equal(mockStore.has('swarpay_bio_phone'), false);
    assert.equal(mockStore.has('swarpay_bio_token'), false);

    assert.deepEqual(await biometrics.getBiometricCredential(), {
      phone: '9876543210',
      biometricToken: 'bio_tok_server_123',
    });

    const bioKeys = Object.keys(parsedStoredBio).sort();
    assert.deepEqual(bioKeys, ['biometricToken', 'phone']);
    assert.equal('pin' in parsedStoredBio, false);
    assert.equal('appPin' in parsedStoredBio, false);
    assert.equal('upiPin' in parsedStoredBio, false);

    const bioSetCountBeforeInvalid = mockState.setCalls.length;
    for (const [badPhone, badBioToken] of [
      ['', 'bio_tok'],
      ['9876543210', ''],
      [undefined, 'bio_tok'],
      ['9876543210', undefined],
      [9876543210, 'bio_tok'],
    ] as Array<[unknown, unknown]>) {
      await assert.rejects(
        () =>
          biometrics.saveBiometricCredential(
            badPhone as string,
            badBioToken as string
          ),
        (err: unknown) =>
          err instanceof Error &&
          !/SecureStore|Values must be strings/i.test(err.message)
      );
    }
    assert.equal(mockState.setCalls.length, bioSetCountBeforeInvalid);

    mockStore.set('swarpay_bio_credential', '{broken-json');
    assert.equal(await biometrics.getBiometricCredential(), null);

    mockStore.set('swarpay_bio_credential', JSON.stringify({ phone: '9876543210' }));
    assert.equal(await biometrics.getBiometricCredential(), null);

    mockStore.clear();
    mockStore.set('swarpay_bio_phone', '9123456789');
    mockStore.set('swarpay_bio_token', 'legacy_bio_token_99');
    assert.deepEqual(await biometrics.getBiometricCredential(), {
      phone: '9123456789',
      biometricToken: 'legacy_bio_token_99',
    });

    mockStore.set('swarpay_bio_credential', JSON.stringify({ phone: '9123456789', biometricToken: 'new_tok' }));
    await biometrics.clearBiometricCredential();
    assert.equal(mockStore.has('swarpay_bio_credential'), false);
    assert.equal(mockStore.has('swarpay_bio_phone'), false);
    assert.equal(mockStore.has('swarpay_bio_token'), false);
    assert.equal(await biometrics.getBiometricCredential(), null);

    mockState.failSet = true;
    await assert.rejects(
      () => biometrics.saveBiometricCredential('9876543210', 'bio_tok_fail'),
      (err: unknown) =>
        err instanceof Error &&
        err.message === 'Biometric credential could not be saved.' &&
        !/native write failure/i.test(err.message)
    );
    mockState.failSet = false;

    mockStore.set(
      'swarpay_bio_credential',
      JSON.stringify({ phone: '9876543210', biometricToken: 'bio_tok_readfail' })
    );
    mockState.failGet = true;
    assert.equal(await biometrics.getBiometricCredential(), null);
    mockState.failGet = false;

    mockState.failDelete = true;
    await biometrics.clearBiometricCredential();
    mockState.failDelete = false;
    await biometrics.clearBiometricCredential();

    mockStore.clear();
    const localAuthResult = await biometrics.authenticateWithBiometrics(
      'Verify fingerprint',
      'Cancel'
    );
    assert.deepEqual(localAuthResult, { success: true });
    assert.equal(mockStore.has('swarpay_access_token'), false);
    assert.equal(await tokenStorage.getAuthToken(), null);

    const apiModule = loadApiModule();
    const normalizedSecureStoreErr = apiModule.normalizeApiError(
      new Error(
        'Invalid value provided to SecureStore. Values must be strings; consider JSON-encoding your values if they are serializable.'
      )
    );
    assert.equal(
      normalizedSecureStoreErr.message,
      'Unable to process your request right now. Please try again.'
    );
    assert.equal(
      /SecureStore|Values must be strings/i.test(normalizedSecureStoreErr.message),
      false
    );

    const authContextSource = fs.readFileSync(
      path.resolve(__dirname, '..', '..', '..', 'src', 'context', 'AuthContext.tsx'),
      'utf8'
    );
    assert.match(authContextSource, /const validToken = extractValidString\(res\?\.access_token\)/);
    assert.match(authContextSource, /authService\.loginBiometric/);
    assert.match(authContextSource, /isStructuredApiError\(err\)/);
    assert.equal(
      /saveBiometricCredential\([^)]*pin/i.test(authContextSource),
      false
    );

    console.log('ALL_SECURESTORE_INTEGRATION_TESTS_PASSED');
  } finally {
    nodeModule._load = originalLoad;
  }
}

void runTests().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
