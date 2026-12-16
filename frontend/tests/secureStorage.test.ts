import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  normalizeStoredTokenInput,
  parseStoredJsonRecord,
  parseStoredToken,
  serializeJsonRecord,
} from '../src/utils/secureStorageHelpers';

assert.equal(normalizeStoredTokenInput('  jwt.header.payload  '), 'jwt.header.payload');

for (const badToken of [undefined, null, '', '   ', 1234, true, {}, { token: 'abc' }, ['abc']]) {
  assert.throws(
    () => normalizeStoredTokenInput(badToken),
    (err: unknown) =>
      err instanceof Error &&
      !/SecureStore|Values must be strings/i.test(err.message)
  );
}

assert.equal(parseStoredToken('valid.jwt.token'), 'valid.jwt.token');
assert.equal(parseStoredToken(JSON.stringify({ accessToken: 'encoded.jwt.token' })), 'encoded.jwt.token');
assert.equal(parseStoredToken(null), null);
assert.equal(parseStoredToken(undefined), null);
assert.equal(parseStoredToken(''), null);
assert.equal(parseStoredToken('   '), null);
assert.equal(parseStoredToken('{bad json'), null);
assert.equal(parseStoredToken(JSON.stringify({ accessToken: '' })), null);
assert.equal(parseStoredToken(JSON.stringify({ wrongKey: 'abc' })), null);

const serializedBio = serializeJsonRecord({
  phone: '9876543210',
  biometricToken: 'bio_tok_12345',
});
assert.equal(typeof serializedBio, 'string');
const decodedBio = parseStoredJsonRecord(serializedBio, ['phone', 'biometricToken']);
assert.deepEqual(decodedBio, {
  phone: '9876543210',
  biometricToken: 'bio_tok_12345',
});
assert.equal(Object.prototype.hasOwnProperty.call(decodedBio, 'pin'), false);

for (const badPayload of [
  { phone: '9876543210', biometricToken: undefined },
  { phone: '', biometricToken: 'bio_tok_12345' },
  { phone: 9876543210, biometricToken: 'bio_tok_12345' },
  {},
]) {
  assert.throws(() => serializeJsonRecord(badPayload));
}

assert.equal(parseStoredJsonRecord(null, ['phone', 'biometricToken']), null);
assert.equal(parseStoredJsonRecord(undefined, ['phone', 'biometricToken']), null);
assert.equal(parseStoredJsonRecord('', ['phone', 'biometricToken']), null);
assert.equal(parseStoredJsonRecord('not-json', ['phone', 'biometricToken']), null);
assert.equal(parseStoredJsonRecord('[]', ['phone', 'biometricToken']), null);
assert.equal(
  parseStoredJsonRecord(JSON.stringify({ phone: '9876543210' }), ['phone', 'biometricToken']),
  null
);
assert.equal(
  parseStoredJsonRecord(
    JSON.stringify({ phone: '9876543210', biometricToken: 123 }),
    ['phone', 'biometricToken']
  ),
  null
);

assert.equal('savingsOpeningHint' in TRANSLATIONS.en.accounts, false);
assert.equal('currentOpeningHint' in TRANSLATIONS.en.accounts, false);
assert.equal('savingsOpeningHint' in TRANSLATIONS.te.accounts, false);
assert.equal('currentOpeningHint' in TRANSLATIONS.te.accounts, false);

const registerSource = fs.readFileSync(
  path.resolve(__dirname, '..', '..', '..', 'src', 'screens', 'auth', 'RegisterScreen.tsx'),
  'utf8'
);
assert.equal(/openingHintText|savingsOpeningHint|currentOpeningHint/.test(registerSource), false);

const manageAccountsSource = fs.readFileSync(
  path.resolve(__dirname, '..', '..', '..', 'src', 'screens', 'accounts', 'ManageAccountsScreen.tsx'),
  'utf8'
);
assert.equal(/openingHintText|savingsOpeningHint|currentOpeningHint/.test(manageAccountsSource), false);

console.log('SecureStorage and registration opening-balance UI regression tests passed.');
