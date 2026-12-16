import assert from 'node:assert/strict';
import { parsePaymentQrPayload } from '../src/features/qr/qrParser';
import { dispatchVoiceCommand } from '../src/features/voice/commandDispatcher';
import {
  parseSpokenAmount,
  parseSpokenMobileNumber,
  parseSpokenRecipientName,
  parseSpokenUpiId,
} from '../src/features/voice/fieldParsers';
import { matchVoiceIntent } from '../src/features/voice/intentMatcher';
import { VoiceNavigationCallbacks } from '../src/features/voice/types';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  formatPhoneNumberForSpeech,
  formatUpiHandleForSpeech,
  prepareSpeechText,
  transliterateLatinWordToTelugu,
} from '../src/utils/speechText';
import {
  buildAccountNumberVoiceConfirmation,
  buildTransferSuccessSpeech,
  formatAmountForSpeech,
  validateConfirmPin,
  validateFullName,
  validateMobileNumber,
  validatePin,
  validateUpiId,
} from '../src/utils/validation';

assert.equal(matchVoiceIntent('నా బ్యాలెన్స్ చూపించు').intent, 'CHECK_BALANCE');
assert.equal(matchVoiceIntent('నా అకౌంట్ బ్యాలెన్స్ ఎంత?').intent, 'CHECK_BALANCE');
assert.equal(matchVoiceIntent('డబ్బులు పంపించు').intent, 'SEND_MONEY');
assert.equal(matchVoiceIntent('ట్రాన్సాక్షన్ హిస్టరీ చూపించు').intent, 'TRANSACTION_HISTORY');
assert.equal(matchVoiceIntent('స్కాన్ QR').intent, 'SCAN_QR');
assert.equal(matchVoiceIntent('Go to home').intent, 'OPEN_HOME');

const sendTe = matchVoiceIntent('రమ్యకు ఐదు వందల రూపాయలు పంపించాలి');
assert.equal(sendTe.intent, 'SEND_MONEY');
assert.equal(sendTe.extractedAmount, '500');
assert.equal(sendTe.extractedRecipientName, 'రమ్య');

assert.equal(matchVoiceIntent('నా ట్రాన్సాక్షన్స్ చూపించు').intent, 'TRANSACTION_HISTORY');
assert.equal(matchVoiceIntent('నా లావాదేవీలు చూపించు').intent, 'TRANSACTION_HISTORY');
assert.equal(matchVoiceIntent('నా ప్రొఫైల్ చూపించు').intent, 'OPEN_PROFILE');
assert.equal(matchVoiceIntent('క్యూఆర్ కోడ్ స్కాన్ చేయాలి').intent, 'SCAN_QR');

const bizTe = matchVoiceIntent('ఈరోజు వ్యాపార ఆదాయం ఎంత?');
assert.equal(bizTe.intent, 'BUSINESS_SUMMARY');
assert.equal(bizTe.isTodayQuery, true);

assert.equal(matchVoiceIntent('నా అకౌంట్స్ చూపించు').intent, 'MANAGE_ACCOUNTS');
assert.equal(matchVoiceIntent('సహాయం కావాలి').intent, 'HELP');
assert.equal(matchVoiceIntent('ట్యుటోరియల్ మళ్లీ చూపించు').intent, 'OPEN_TUTORIAL');

const langTe = matchVoiceIntent('తెలుగులో మాట్లాడండి');
assert.equal(langTe.intent, 'CHANGE_LANGUAGE');
assert.equal(langTe.targetLanguage, 'te');

const selBizTe = matchVoiceIntent('బిజినెస్ అకౌంట్ ఎంచుకో');
assert.equal(selBizTe.intent, 'SELECT_ACCOUNT');
assert.equal(selBizTe.targetAccountType, 'current');

assert.equal(matchVoiceIntent('Check my balance.').intent, 'CHECK_BALANCE');

const sendEn = matchVoiceIntent('Send 500 rupees to Ramya.');
assert.equal(sendEn.intent, 'SEND_MONEY');
assert.equal(sendEn.extractedAmount, '500');
assert.equal(sendEn.extractedRecipientName, 'Ramya');

assert.equal(matchVoiceIntent('Show my transactions.').intent, 'TRANSACTION_HISTORY');
assert.equal(matchVoiceIntent('Open my profile').intent, 'OPEN_PROFILE');
assert.equal(matchVoiceIntent('Scan QR code.').intent, 'SCAN_QR');

const bizEn = matchVoiceIntent("Show today's business summary.");
assert.equal(bizEn.intent, 'BUSINESS_SUMMARY');
assert.equal(bizEn.isTodayQuery, true);

assert.equal(matchVoiceIntent('Manage my accounts.').intent, 'MANAGE_ACCOUNTS');
assert.equal(matchVoiceIntent('Open help.').intent, 'HELP');
assert.equal(matchVoiceIntent('Open tutorial.').intent, 'OPEN_TUTORIAL');

const langEn = matchVoiceIntent('Change language to Telugu.');
assert.equal(langEn.intent, 'CHANGE_LANGUAGE');
assert.equal(langEn.targetLanguage, 'te');

const selBizEn = matchVoiceIntent('Select my current account.');
assert.equal(selBizEn.intent, 'SELECT_ACCOUNT');
assert.equal(selBizEn.targetAccountType, 'current');

const selSavEn = matchVoiceIntent('Select my savings account.');
assert.equal(selSavEn.intent, 'SELECT_ACCOUNT');
assert.equal(selSavEn.targetAccountType, 'savings');

assert.equal(matchVoiceIntent('').intent, 'UNKNOWN');
assert.equal(matchVoiceIntent('random unclear audio noise').intent, 'UNKNOWN');

assert.equal(parseSpokenAmount('ఐదు వందల రూపాయలు'), '500');
assert.equal(parseSpokenAmount('రెండు వేల ఐదు వందలు'), '2500');
assert.equal(parseSpokenAmount('వంద రూపాయలు'), '100');
assert.equal(parseSpokenAmount('five hundred rupees'), '500');
assert.equal(parseSpokenAmount('two thousand five hundred'), '2500');
assert.equal(parseSpokenAmount('₹250.50'), '250.50');
assert.equal(parseSpokenAmount('no amount here'), null);
assert.equal(formatAmountForSpeech('500', 'te'), '500 రూపాయలు');
assert.equal(formatAmountForSpeech('500', 'en'), '500 rupees');

assert.equal(parseSpokenMobileNumber('98765 43210'), '9876543210');
assert.equal(
  parseSpokenMobileNumber('తొమ్మిది ఎనిమిది ఏడు ఆరు ఐదు నాలుగు మూడు రెండు ఒకటి సున్నా'),
  '9876543210'
);
assert.equal(parseSpokenMobileNumber('12345'), null);
assert.equal(parseSpokenUpiId('shop at swarpay'), 'shop@swarpay');
assert.equal(parseSpokenUpiId('ravi అట్ swarpay'), 'ravi@swarpay');
assert.equal(parseSpokenUpiId('invalid upi'), null);
assert.equal(parseSpokenRecipientName('రమ్యకు ఐదు వందల రూపాయలు పంపించాలి'), 'రమ్య');
assert.equal(parseSpokenRecipientName('Send 500 rupees to Ramya'), 'Ramya');

assert.ok(TRANSLATIONS.te.voice.unknownCommandPrompt.length > 0);
assert.ok(TRANSLATIONS.en.voice.unknownCommandPrompt.length > 0);
assert.equal(TRANSLATIONS.te.help.quickTopics.length, 7);
assert.equal(TRANSLATIONS.en.help.quickTopics.length, 7);
assert.equal(TRANSLATIONS.te.tutorial.steps.length, 8);
assert.equal(TRANSLATIONS.en.tutorial.steps.length, 8);

assert.equal(parsePaymentQrPayload('upi://pay?pa=kirana@swarpay&pn=Kirana&am=150').valid, true);
assert.equal(parsePaymentQrPayload('https://not-payment.example').valid, false);
assert.equal(validateFullName('Ramya'), null);
assert.equal(validateMobileNumber('9876543210'), null);
assert.equal(validatePin('1234'), null);
assert.equal(validateConfirmPin('1234', '1234'), null);
assert.equal(validateUpiId('ramya@swarpay'), null);

async function runDispatchTests() {
  const events: string[] = [];
  const spokenMessages: string[] = [];
  const errors: string[] = [];

  const callbacks: VoiceNavigationCallbacks = {
    onOpenBalance: () => events.push('Balance'),
    onOpenSendMoney: (params) =>
      events.push(`SendMoney:${params?.recipientName || ''}:${params?.presetAmount || ''}`),
    onOpenTransactionHistory: () => events.push('TransactionHistory'),
    onOpenProfile: () => events.push('Profile'),
    onOpenScanQR: () => events.push('ScanQR'),
    onOpenBusinessSummary: (params) =>
      events.push(`BusinessSummary:${String(Boolean(params?.autoSpeak))}`),
    onOpenManageAccounts: () => events.push('ManageAccounts'),
    onOpenTutorial: () => events.push('Tutorial'),
    onChangeLanguage: (lang) => {
      events.push(`Language:${lang}`);
    },
    onSelectAccount: (criteria) => {
      events.push(`SelectAccount:${criteria.accountType || ''}`);
      return true;
    },
    onShowHelp: () => events.push('Help'),
  };

  const phrases = [
    'నా బ్యాలెన్స్ చూపించు',
    'రమ్యకు ఐదు వందల రూపాయలు పంపించాలి',
    'నా ట్రాన్సాక్షన్స్ చూపించు',
    'నా ప్రొఫైల్ చూపించు',
    'క్యూఆర్ కోడ్ స్కాన్ చేయాలి',
    'ఈరోజు వ్యాపార ఆదాయం ఎంత?',
    'నా అకౌంట్స్ చూపించు',
    'ట్యుటోరియల్ మళ్లీ చూపించు',
    'తెలుగులో మాట్లాడండి',
    'బిజినెస్ అకౌంట్ ఎంచుకో',
    'సహాయం కావాలి',
  ];

  for (const phrase of phrases) {
    const match = matchVoiceIntent(phrase);
    const outcome = await dispatchVoiceCommand(match, {
      language: 'te',
      callbacks,
      speak: (msg) => {
        spokenMessages.push(msg);
      },
      onError: (msg) => errors.push(msg),
    });
    assert.equal(outcome.handled, true);
    assert.equal(outcome.autoSubmittedTransfer, false);
  }

  assert.deepEqual(events, [
    'Balance',
    'SendMoney:రమ్య:500',
    'TransactionHistory',
    'Profile',
    'ScanQR',
    'BusinessSummary:true',
    'ManageAccounts',
    'Tutorial',
    'Language:te',
    'SelectAccount:current',
    'Help',
  ]);

  const prevLen = events.length;
  const unclearOutcome = await dispatchVoiceCommand(
    matchVoiceIntent('garbled unclear phrase'),
    {
      language: 'te',
      callbacks,
      speak: (msg) => {
        spokenMessages.push(msg);
      },
      onError: (msg) => errors.push(msg),
    }
  );
  assert.equal(unclearOutcome.handled, false);
  assert.equal(unclearOutcome.requestedClarification, true);
  assert.equal(events.length, prevLen);
  assert.equal(errors.length, 1);

  assert.equal(
    transliterateLatinWordToTelugu('Vaishnavi'),
    'వైష్ణవి'
  );
  assert.equal(
    transliterateLatinWordToTelugu('Yerramilli'),
    'యెర్రమిల్లి'
  );
  assert.equal(
    prepareSpeechText('Vaishnavi Yerramilli', 'te'),
    'వైష్ణవి యెర్రమిల్లి'
  );
  assert.equal(
    prepareSpeechText('Vaishnavi Yerramilli', 'en'),
    'Vaishnavi Yerramilli'
  );
  assert.equal(
    prepareSpeechText('స్వీకర్త: Vaishnavi Yerramilli (vaishnavi@axl)', 'te'),
    'స్వీకర్త: వైష్ణవి యెర్రమిల్లి (వైష్ణవి ఎట్ యాక్సిల్)'
  );
  assert.equal(transliterateLatinWordToTelugu('Ramya'), 'రమ్య');
  assert.equal(transliterateLatinWordToTelugu('Ramaiah'), 'రమయ్య');
  assert.equal(transliterateLatinWordToTelugu('Srikanth'), 'శ్రీకంత్');
  assert.equal(transliterateLatinWordToTelugu('Lakshmi'), 'లక్ష్మి');
  assert.equal(transliterateLatinWordToTelugu('SwarPay'), 'స్వర్‌పే');

  assert.equal(
    buildAccountNumberVoiceConfirmation('990011001012', 'en'),
    'Account number entered successfully. The last four digits are 1012.'
  );
  assert.equal(
    buildAccountNumberVoiceConfirmation('990011001012', 'te'),
    'ఖాతా నంబర్ నమోదు చేయబడింది. చివరి నాలుగు అంకెలు 1012.'
  );
  assert.equal(buildAccountNumberVoiceConfirmation('12', 'en'), '');
  assert.equal(
    buildAccountNumberVoiceConfirmation('990011001012', 'en').includes('99001100'),
    false
  );

  assert.equal(
    buildTransferSuccessSpeech('Vaishnavi', '500', 'en'),
    'Your payment of 500 rupees to Vaishnavi was successful.'
  );
  assert.equal(
    prepareSpeechText(buildTransferSuccessSpeech('Vaishnavi', '500', 'te'), 'te'),
    'వైష్ణవికి 500 రూపాయలు పంపడం విజయవంతమైంది.'
  );
  assert.equal(
    buildTransferSuccessSpeech('Friend PhonePe', '250', 'en', 'recorded'),
    'Demo payment of 250 rupees to Friend PhonePe has been recorded.'
  );
  assert.equal(
    prepareSpeechText(
      buildTransferSuccessSpeech('Vaishnavi', '250', 'te', 'recorded'),
      'te'
    ),
    'వైష్ణవికి 250 రూపాయలు డెమో చెల్లింపు నమోదు చేయబడింది.'
  );
  assert.equal(
    'generateDemoAccountBtn' in TRANSLATIONS.en.auth,
    false
  );
  assert.equal(
    'currentBalance' in TRANSLATIONS.en.business,
    false
  );

  assert.equal(
    formatPhoneNumberForSpeech('8688883409', 'en'),
    'Eight, six, eight, eight, eight, eight, three, four, zero, nine.'
  );
  assert.equal(
    formatPhoneNumberForSpeech('8688883409', 'te'),
    'ఎనిమిది, ఆరు, ఎనిమిది, ఎనిమిది, ఎనిమిది, ఎనిమిది, మూడు, నాలుగు, సున్నా, తొమ్మిది.'
  );
  assert.equal(
    formatPhoneNumberForSpeech('08012-34567', 'en'),
    'Zero, eight, zero, one, two, three, four, five, six, seven.'
  );
  assert.equal(
    formatPhoneNumberForSpeech('0801234567', 'te'),
    'సున్నా, ఎనిమిది, సున్నా, ఒకటి, రెండు, మూడు, నాలుగు, ఐదు, ఆరు, ఏడు.'
  );
  assert.equal(formatPhoneNumberForSpeech('', 'en'), '');
  assert.equal(
    formatUpiHandleForSpeech('8688883409@ybl', 'en'),
    'Eight, six, eight, eight, eight, eight, three, four, zero, nine at ybl'
  );
  assert.equal(
    prepareSpeechText(formatUpiHandleForSpeech('8688883409@ybl', 'te'), 'te'),
    'ఎనిమిది, ఆరు, ఎనిమిది, ఎనిమిది, ఎనిమిది, ఎనిమిది, మూడు, నాలుగు, సున్నా, తొమ్మిది ఎట్ వై బి ఎల్'
  );

  const phoneDispatchSpoken: string[] = [];
  const phoneSendEn = matchVoiceIntent('Send 500 rupees to 8688883409.');
  const phoneDispatchEn = await dispatchVoiceCommand(phoneSendEn, {
    language: 'en',
    callbacks,
    speak: (msg) => {
      phoneDispatchSpoken.push(msg);
    },
  });
  assert.equal(phoneDispatchEn.handled, true);
  assert.equal(phoneDispatchEn.autoSubmittedTransfer, false);
  assert.equal(
    phoneDispatchSpoken[0].includes(
      'Eight, six, eight, eight, eight, eight, three, four, zero, nine'
    ),
    true
  );
  assert.equal(phoneDispatchSpoken[0].includes('500 rupees'), true);

  const phoneSendTe = matchVoiceIntent('8688883409కు 500 రూపాయలు పంపించు');
  const phoneDispatchTe = await dispatchVoiceCommand(phoneSendTe, {
    language: 'te',
    callbacks,
    speak: (msg) => {
      phoneDispatchSpoken.push(msg);
    },
  });
  assert.equal(phoneDispatchTe.handled, true);
  assert.equal(
    phoneDispatchSpoken[1].includes(
      'ఎనిమిది, ఆరు, ఎనిమిది, ఎనిమిది, ఎనిమిది, ఎనిమిది, మూడు, నాలుగు, సున్నా, తొమ్మిది'
    ),
    true
  );

  console.log('ALL_SWARPAY_UNIT_TESTS_PASSED');
}

void runDispatchTests();
