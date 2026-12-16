import assert from 'node:assert/strict';
import { TRANSLATIONS } from '../src/i18n/translations';
import { resolveLocalizedError } from '../src/utils/errorHelpers';
import { buildPaymentOutcomePresentation } from '../src/utils/paymentOutcome';
import { prepareSpeechText } from '../src/utils/speechText';

const newExternalEn = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_ext_101',
    amount: '500.00',
    status: 'recorded',
    already_processed: false,
    sender_name: 'Vaishnavi',
    receiver_name: 'Rahul',
    receiver_upi_id: 'rahul@okaxis',
    is_external_upi: true,
  },
  {
    language: 'en',
  }
);
assert.equal(newExternalEn.kind, 'success');
assert.equal(newExternalEn.variant, 'success');
assert.equal(newExternalEn.shouldResetForm, true);
assert.equal(newExternalEn.displayText.includes('Payment Successful'), true);
assert.equal(newExternalEn.displayText.includes('Rahul'), true);
assert.equal(newExternalEn.displayText.includes('Vaishnavi'), false);
assert.equal(
  newExternalEn.speechText,
  'Your payment of 500 rupees to Rahul was successful.'
);
assert.equal(
  /demo payment|already registered|simulated|utr|npci|settled with bank/i.test(
    `${newExternalEn.displayText} ${newExternalEn.speechText}`
  ),
  false
);

const newExternalTe = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_ext_102',
    amount: '500.00',
    status: 'recorded',
    already_processed: false,
    sender_name: 'Vaishnavi',
    receiver_name: 'Rahul',
    receiver_upi_id: 'rahul@okaxis',
    is_external_upi: true,
  },
  {
    language: 'te',
  }
);
assert.equal(newExternalTe.kind, 'success');
assert.equal(newExternalTe.variant, 'success');
assert.equal(newExternalTe.displayText.includes('చెల్లింపు విజయవంతమైంది'), true);
assert.equal(newExternalTe.displayText.includes('Vaishnavi'), false);
assert.equal(
  prepareSpeechText(newExternalTe.speechText, 'te'),
  'రహుల్కి 500 రూపాయలు పంపడం విజయవంతమైంది.'
);
assert.equal(
  /డెమో|already registered|నమోదు చేయబడింది/i.test(newExternalTe.speechText),
  false
);

const replayEn = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_ext_101',
    amount: '500.00',
    status: 'recorded',
    already_processed: true,
    sender_name: 'Vaishnavi',
    receiver_name: 'Rahul',
  },
  { language: 'en' }
);
assert.equal(replayEn.kind, 'already_processed');
assert.equal(replayEn.variant, 'warning');
assert.equal(replayEn.displayText.includes('Payment Successful'), false);
assert.equal(replayEn.speechText, 'This payment has already been processed.');

const replayTe = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_ext_101',
    amount: '500.00',
    status: 'recorded',
    already_processed: true,
    sender_name: 'Vaishnavi',
    receiver_name: 'Rahul',
  },
  { language: 'te' }
);
assert.equal(replayTe.kind, 'already_processed');
assert.equal(replayTe.variant, 'warning');
assert.equal(replayTe.displayText.includes('చెల్లింపు విజయవంతమైంది'), false);
assert.equal(replayTe.speechText, 'ఈ చెల్లింపు ఇప్పటికే ప్రాసెస్ చేయబడింది.');

const failedEn = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_fail_1',
    amount: '250.00',
    status: 'failed',
  },
  { language: 'en', fallbackRecipientName: 'Rahul' }
);
assert.equal(failedEn.kind, 'failed');
assert.equal(failedEn.variant, 'error');
assert.equal(failedEn.shouldResetForm, false);
assert.equal(failedEn.displayText.includes('Payment Failed'), true);

const failedTe = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_fail_2',
    amount: '250.00',
    status: 'failed',
  },
  { language: 'te', fallbackRecipientName: 'Rahul' }
);
assert.equal(failedTe.kind, 'failed');
assert.equal(failedTe.variant, 'error');
assert.equal(failedTe.displayText.includes('చెల్లింపు విఫలమైంది'), true);

const pendingEn = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_pend_1',
    amount: '250.00',
    status: 'pending',
  },
  { language: 'en', fallbackRecipientName: 'Rahul' }
);
assert.equal(pendingEn.kind, 'pending');
assert.equal(pendingEn.variant, 'warning');
assert.equal(pendingEn.displayText.includes('Transaction Pending'), true);
assert.equal(pendingEn.speechText.includes('Payment Successful'), false);

const pendingTe = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_pend_2',
    amount: '250.00',
    status: 'pending',
  },
  { language: 'te', fallbackRecipientName: 'Rahul' }
);
assert.equal(pendingTe.kind, 'pending');
assert.equal(pendingTe.variant, 'warning');
assert.equal(pendingTe.displayText.includes('లావాదేవీ పెండింగ్‌లో ఉంది'), true);
assert.equal(pendingTe.speechText.includes('విజయవంతమైంది'), false);

const phoneRecipient = buildPaymentOutcomePresentation(
  {
    transaction_id: 'txn_mob_1',
    amount: '150.00',
    status: 'completed',
    sender_name: 'Vaishnavi',
    receiver_name: null,
    receiver_phone: '8688883409',
  },
  { language: 'en', fallbackRecipientHandle: '8688883409' }
);
assert.equal(phoneRecipient.displayText.includes('Vaishnavi'), false);
assert.equal(
  phoneRecipient.speechText.includes('eight, six, eight, eight, eight, eight, three, four, zero, nine'),
  true
);

assert.equal(
  resolveLocalizedError(
    { status: 400, message: 'Insufficient balance', isNetworkError: false },
    'en'
  ),
  'Your balance is insufficient.'
);
assert.equal(
  resolveLocalizedError(
    { status: 403, message: 'Invalid PIN', isNetworkError: false },
    'en'
  ),
  'Incorrect UPI PIN. Please try again.'
);
assert.equal(
  resolveLocalizedError(
    { status: 404, message: 'Recipient not found', isNetworkError: false },
    'te'
  ),
  TRANSLATIONS.te.errors.recipientNotFound
);
assert.equal(
  /Note: Payments are recorded in SwarPay without live bank settlement\./.test(
    TRANSLATIONS.en.sendMoney.simulatedUpiBanner
  ),
  true
);

console.log('ALL_PAYMENT_EXPERIENCE_TESTS_PASSED');
