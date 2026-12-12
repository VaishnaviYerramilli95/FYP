import assert from 'node:assert/strict';
import {
  buildBusinessSummarySpeech,
  calculateDailyBusinessTotals,
  getIndianLocalDateString,
  isSameIndianLocalDate,
} from '../src/features/business/businessCalculations';
import { classifyScannedQrAccount } from '../src/features/qr/qrAccountClassifier';
import {
  parsePaymentQrPayload,
  shouldAcceptBarcodeScan,
} from '../src/features/qr/qrParser';
import { dispatchVoiceCommand } from '../src/features/voice/commandDispatcher';
import { matchVoiceIntent } from '../src/features/voice/intentMatcher';
import { VoiceNavigationCallbacks } from '../src/features/voice/types';
import { TRANSLATIONS } from '../src/i18n/translations';
import { BankAccount, BusinessTransactionItem } from '../src/types/api';

// ============================================================================
// 1. QR SCANNER DECODING, VALIDATION, CLASSIFICATION & DUPLICATE PROTECTION
// ============================================================================

// 1. Valid PhonePe-style UPI QR
const phonePeQr = parsePaymentQrPayload(
  'upi://pay?pa=vaishnavi@axl&pn=Vaishnavi&cu=INR'
);
assert.equal(phonePeQr.valid, true);
if (phonePeQr.valid) {
  assert.equal(phonePeQr.recipient.upiId, 'vaishnavi@axl');
  assert.equal(phonePeQr.recipient.merchantName, 'Vaishnavi');
  assert.equal(phonePeQr.recipient.currency, 'INR');
  assert.equal(phonePeQr.recipient.presetAmount, undefined);
  assert.equal(phonePeQr.recipient.providerHint, 'PhonePe');
}

// 2. Valid Google Pay-style UPI QR (even with mc=0000 personal placeholder)
const gpayQr = parsePaymentQrPayload(
  'upi://pay?pa=ramesh.kumar@okaxis&pn=Ramesh%20Kumar&cu=INR&mc=0000'
);
assert.equal(gpayQr.valid, true);
if (gpayQr.valid) {
  assert.equal(gpayQr.recipient.upiId, 'ramesh.kumar@okaxis');
  assert.equal(gpayQr.recipient.merchantName, 'Ramesh Kumar');
  assert.equal(gpayQr.recipient.currency, 'INR');
  assert.equal(gpayQr.recipient.merchantCategoryCode, '0000');
  assert.equal(gpayQr.recipient.providerHint, 'Google Pay');
}

// 3. Valid Paytm-style UPI QR with merchant metadata (mc=5411, tr, mode, orgid)
const paytmQr = parsePaymentQrPayload(
  'upi://pay?pa=saikirana@paytm&pn=Sri%20Sai%20Kirana&mc=5411&tr=TXN20261212&mode=02&orgid=159002&cu=INR'
);
assert.equal(paytmQr.valid, true);
if (paytmQr.valid) {
  assert.equal(paytmQr.recipient.upiId, 'saikirana@paytm');
  assert.equal(paytmQr.recipient.merchantName, 'Sri Sai Kirana');
  assert.equal(paytmQr.recipient.merchantCategoryCode, '5411');
  assert.equal(paytmQr.recipient.transactionRef, 'TXN20261212');
  assert.equal(paytmQr.recipient.paymentMode, '02');
  assert.equal(paytmQr.recipient.orgId, '159002');
  assert.equal(paytmQr.recipient.providerHint, 'Paytm');
}

// 4. Valid UPI QR with a fixed amount
const fixedAmtQr = parsePaymentQrPayload(
  'upi://pay?pa=tea.stall@ybl&pn=Tea%20Stall&am=45.5&cu=INR'
);
assert.equal(fixedAmtQr.valid, true);
if (fixedAmtQr.valid) {
  assert.equal(fixedAmtQr.recipient.presetAmount, '45.50');
}

// 5. Valid UPI QR without an amount & missing optional currency
const noAmtQr = parsePaymentQrPayload('upi://pay?pa=friend@ibl');
assert.equal(noAmtQr.valid, true);
if (noAmtQr.valid) {
  assert.equal(noAmtQr.recipient.upiId, 'friend@ibl');
  assert.equal(noAmtQr.recipient.presetAmount, undefined);
  assert.equal(noAmtQr.recipient.merchantName, undefined);
  assert.equal(noAmtQr.recipient.currency, undefined);
}

// 6. Valid QR with a transaction note & 11. URL-encoded payee name + case-insensitive keys
const encodedQr = parsePaymentQrPayload(
  'UPI://PAY?PA=Lakshmi.Store@OKICICI&PN=Lakshmi+General%20Store&TN=Monthly%20Groceries&CU=inr'
);
assert.equal(encodedQr.valid, true);
if (encodedQr.valid) {
  assert.equal(encodedQr.recipient.upiId, 'Lakshmi.Store@OKICICI');
  assert.equal(encodedQr.recipient.merchantName, 'Lakshmi General Store');
  assert.equal(encodedQr.recipient.note, 'Monthly Groceries');
  assert.equal(encodedQr.recipient.currency, 'INR');
}

// 7. Missing UPI ID
assert.equal(parsePaymentQrPayload('upi://pay?pn=Someone&am=100').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay?pa=invalidupi&am=100').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay?pa=a_@sbi&pn=Bad').valid, false);

// 8. Malformed QR
assert.equal(parsePaymentQrPayload('').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay?').valid, false);
assert.equal(parsePaymentQrPayload('upi://collect?pa=abc@ybl').valid, false);

// 9. Non-UPI website QR / random text
assert.equal(parsePaymentQrPayload('https://phonepe.com/app').valid, false);
assert.equal(parsePaymentQrPayload('Random plain text QR').valid, false);

// 10. Invalid amount & invalid currency
assert.equal(parsePaymentQrPayload('upi://pay?pa=test@ybl&am=0').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay?pa=test@ybl&am=-50').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay?pa=test@ybl&am=abc').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay?pa=test@ybl&am=100abc').valid, false);
assert.equal(parsePaymentQrPayload('upi://pay?pa=test@ybl&cu=USD').valid, false);

// 12. Duplicate scan prevention
const firstScan = { payload: 'upi://pay?pa=vaishnavi@axl', timestamp: 1000 };
assert.equal(
  shouldAcceptBarcodeScan('upi://pay?pa=vaishnavi@axl', 2000, firstScan, false),
  false
);
assert.equal(
  shouldAcceptBarcodeScan('upi://pay?pa=vaishnavi@axl', 4000, firstScan, false),
  true
);
assert.equal(
  shouldAcceptBarcodeScan('upi://pay?pa=other@ybl', 1500, firstScan, false),
  true
);
assert.equal(
  shouldAcceptBarcodeScan('upi://pay?pa=other@ybl', 1500, firstScan, true),
  false
);

// 14 & 15. Unknown vs Verified Account Type Classification
const ownAccounts: BankAccount[] = [
  {
    id: 'acc_personal_1',
    ownerId: 'u1',
    displayName: 'Vaishnavi Personal',
    accountType: 'personal',
    maskedAccountNumber: '•••• 1111',
    upiId: 'vaishnavi@axl',
    isSimulated: true,
    createdAt: '2026-12-12T00:00:00Z',
  },
  {
    id: 'acc_biz_1',
    ownerId: 'u1',
    displayName: 'Kirana Business',
    accountType: 'business',
    maskedAccountNumber: '•••• 2222',
    upiId: 'kirana@swarpay',
    isSimulated: true,
    createdAt: '2026-12-12T00:00:00Z',
  },
];

// Own PhonePe QR matched securely against logged-in user's account -> personal
if (phonePeQr.valid) {
  const ownPersonalMatch = classifyScannedQrAccount(phonePeQr.recipient, ownAccounts);
  assert.equal(ownPersonalMatch.accountTypeStatus, 'personal');
  assert.equal(ownPersonalMatch.verificationSource, 'own_account');

  // Same QR scanned when NOT matching own accounts -> MUST be unknown (never guess from @axl)
  const externalUnverified = classifyScannedQrAccount(phonePeQr.recipient, []);
  assert.equal(externalUnverified.accountTypeStatus, 'unknown');
  assert.equal(externalUnverified.verificationSource, 'unverified');
}

// Google Pay QR with mc=0000 and no account match -> MUST stay unknown
if (gpayQr.valid) {
  const gpayClassified = classifyScannedQrAccount(gpayQr.recipient, ownAccounts);
  assert.equal(gpayClassified.accountTypeStatus, 'unknown');
}

// Paytm QR with trustworthy merchant MCC mc=5411 -> verified business
if (paytmQr.valid) {
  const paytmClassified = classifyScannedQrAccount(paytmQr.recipient, ownAccounts);
  assert.equal(paytmClassified.accountTypeStatus, 'business');
  assert.equal(paytmClassified.verificationSource, 'merchant_metadata');
}

// Backend verified match override when provided
if (encodedQr.valid) {
  const backendClassified = classifyScannedQrAccount(encodedQr.recipient, [], {
    matched: true,
    accountType: 'business',
    accountId: 'biz_99',
    displayName: 'Lakshmi Store',
  });
  assert.equal(backendClassified.accountTypeStatus, 'business');
  assert.equal(backendClassified.verificationSource, 'backend_verified');
}

// ============================================================================
// 2. BUSINESS CALCULATIONS & INDIAN TIMEZONE (IST)
// ============================================================================

// 2026-12-12T18:29:00Z == 2026-12-12 23:59:00 IST
assert.equal(
  getIndianLocalDateString(new Date('2026-12-12T18:29:00Z')),
  '2026-12-12'
);
// 2026-12-12T18:31:00Z == 2026-12-13 00:01:00 IST
assert.equal(
  getIndianLocalDateString(new Date('2026-12-12T18:31:00Z')),
  '2026-12-13'
);
assert.equal(
  isSameIndianLocalDate('2026-12-11T18:31:00Z', '2026-12-12'),
  true
);

const sampleBusinessTxs: Array<BusinessTransactionItem & { account_id?: string }> = [
  {
    transaction_id: 'tx_1',
    account_id: 'biz_1',
    transaction_type: 'transfer',
    direction: 'incoming',
    amount: '3000.00',
    description: 'Customer sale 1',
    status: 'completed',
    created_at: '2026-12-12T06:00:00Z', // 11:30 IST
  },
  {
    transaction_id: 'tx_2',
    account_id: 'biz_1',
    transaction_type: 'transfer',
    direction: 'incoming',
    amount: '2000.00',
    description: 'Customer sale 2',
    status: 'completed',
    created_at: '2026-12-12T18:00:00Z', // 23:30 IST on 2026-12-12
  },
  // Duplicate tx_2 should NOT be double counted
  {
    transaction_id: 'tx_2',
    account_id: 'biz_1',
    transaction_type: 'transfer',
    direction: 'incoming',
    amount: '2000.00',
    description: 'Duplicate entry',
    status: 'completed',
    created_at: '2026-12-12T18:00:00Z',
  },
  {
    transaction_id: 'tx_3',
    account_id: 'biz_1',
    transaction_type: 'transfer',
    direction: 'outgoing',
    amount: '1500.00',
    description: 'Supplier stock',
    status: 'completed',
    created_at: '2026-12-12T09:00:00Z',
  },
  // Failed tx MUST be excluded
  {
    transaction_id: 'tx_failed',
    account_id: 'biz_1',
    transaction_type: 'transfer',
    direction: 'incoming',
    amount: '9999.00',
    description: 'Failed payment',
    status: 'failed',
    created_at: '2026-12-12T10:00:00Z',
  },
  // Another account MUST be excluded
  {
    transaction_id: 'tx_other_acc',
    account_id: 'personal_1',
    transaction_type: 'transfer',
    direction: 'incoming',
    amount: '750.00',
    description: 'Personal transfer',
    status: 'completed',
    created_at: '2026-12-12T11:00:00Z',
  },
  // Next IST day MUST be excluded
  {
    transaction_id: 'tx_tomorrow_ist',
    account_id: 'biz_1',
    transaction_type: 'transfer',
    direction: 'incoming',
    amount: '800.00',
    description: 'Tomorrow IST',
    status: 'completed',
    created_at: '2026-12-12T18:35:00Z', // 2026-12-13 00:05 IST
  },
];

const totals = calculateDailyBusinessTotals(sampleBusinessTxs, '2026-12-12', 'biz_1');
assert.equal(totals.totalIncome, '5000.00');
assert.equal(totals.totalExpenses, '1500.00');
assert.equal(totals.netBalance, '3500.00');
assert.equal(totals.incomeTransactions, 2);
assert.equal(totals.expenseTransactions, 1);
assert.equal(totals.transactionCount, 3);

// Empty list yields zero totals
const emptyTotals = calculateDailyBusinessTotals([], '2026-12-12', 'biz_1');
assert.equal(emptyTotals.totalIncome, '0.00');
assert.equal(emptyTotals.totalExpenses, '0.00');
assert.equal(emptyTotals.netBalance, '0.00');
assert.equal(emptyTotals.transactionCount, 0);

// ============================================================================
// 3. VOICE BUSINESS SUMMARY INTENTS & BILINGUAL SPEECH FORMATTING
// ============================================================================

const summaryPayload = {
  account_id: 'biz_1',
  business_name: 'Sri Sai Kirana',
  date: '2026-12-12',
  summary_date: '2026-12-12',
  period: 'today' as const,
  total_income: '5000.00',
  total_expenses: '1500.00',
  today_income: '5000.00',
  today_expenses: '1500.00',
  net_balance: '3500.00',
  income_transactions: 2,
  expense_transactions: 1,
  transaction_count: 3,
  current_balance: '12000.00',
};

const speechEn = buildBusinessSummarySpeech(summaryPayload, 'en');
assert.ok(speechEn.includes('Sri Sai Kirana'));
assert.ok(speechEn.includes('5000 rupees'));
assert.ok(speechEn.includes('1500 rupees'));
assert.ok(speechEn.includes('3500 rupees'));

const speechTe = buildBusinessSummarySpeech(summaryPayload, 'te');
assert.ok(speechTe.includes('Sri Sai Kirana'));
assert.ok(speechTe.includes('5000 రూపాయలు'));
assert.ok(speechTe.includes('1500 రూపాయలు'));
assert.ok(speechTe.includes('3500 రూపాయలు'));

// English business queries
const qIncomeEn = matchVoiceIntent("What is today's business income?");
assert.equal(qIncomeEn.intent, 'BUSINESS_SUMMARY');
assert.equal(qIncomeEn.isTodayQuery, true);
assert.equal(qIncomeEn.businessMetricFocus, 'income');

const qExpEn = matchVoiceIntent("Tell me today's expenses.");
assert.equal(qExpEn.intent, 'BUSINESS_SUMMARY');
assert.equal(qExpEn.isTodayQuery, true);
assert.equal(qExpEn.businessMetricFocus, 'expenses');

const qNetEn = matchVoiceIntent('What is my net balance today?');
assert.equal(qNetEn.intent, 'BUSINESS_SUMMARY');
assert.equal(qNetEn.isTodayQuery, true);
assert.equal(qNetEn.businessMetricFocus, 'net_balance');

const qCountEn = matchVoiceIntent('How many transactions happened today?');
assert.equal(qCountEn.intent, 'BUSINESS_SUMMARY');
assert.equal(qCountEn.isTodayQuery, true);
assert.equal(qCountEn.businessMetricFocus, 'count');

const qSumEn = matchVoiceIntent("Give me today's business summary.");
assert.equal(qSumEn.intent, 'BUSINESS_SUMMARY');
assert.equal(qSumEn.isTodayQuery, true);
assert.equal(qSumEn.businessMetricFocus, 'all');

// Telugu business queries
const qIncomeTe = matchVoiceIntent('ఈరోజు వ్యాపార ఆదాయం ఎంత?');
assert.equal(qIncomeTe.intent, 'BUSINESS_SUMMARY');
assert.equal(qIncomeTe.isTodayQuery, true);
assert.equal(qIncomeTe.businessMetricFocus, 'income');

const qExpTe = matchVoiceIntent('ఈరోజు ఖర్చులు ఎంత?');
assert.equal(qExpTe.intent, 'BUSINESS_SUMMARY');
assert.equal(qExpTe.isTodayQuery, true);
assert.equal(qExpTe.businessMetricFocus, 'expenses');

const qNetTe = matchVoiceIntent('ఈరోజు నికర బ్యాలెన్స్ ఎంత?');
assert.equal(qNetTe.intent, 'BUSINESS_SUMMARY');
assert.equal(qNetTe.isTodayQuery, true);
assert.equal(qNetTe.businessMetricFocus, 'net_balance');

const qCountTe = matchVoiceIntent('ఈరోజు ఎన్ని లావాదేవీలు జరిగాయి?');
assert.equal(qCountTe.intent, 'BUSINESS_SUMMARY');
assert.equal(qCountTe.isTodayQuery, true);
assert.equal(qCountTe.businessMetricFocus, 'count');

const qSumTe = matchVoiceIntent('ఈరోజు వ్యాపార సారాంశం చెప్పు');
assert.equal(qSumTe.intent, 'BUSINESS_SUMMARY');
assert.equal(qSumTe.isTodayQuery, true);

// Non-business intents stay intact
assert.equal(matchVoiceIntent('What is my balance?').intent, 'CHECK_BALANCE');
assert.equal(matchVoiceIntent('Show my transactions.').intent, 'TRANSACTION_HISTORY');

// Translation completeness for Member 4 keys
assert.ok(TRANSLATIONS.en.qr.frameInstruction.length > 0);
assert.ok(TRANSLATIONS.te.qr.frameInstruction.length > 0);
assert.ok(TRANSLATIONS.en.qr.detailsScreenTitle.length > 0);
assert.ok(TRANSLATIONS.te.qr.detailsScreenTitle.length > 0);
assert.ok(TRANSLATIONS.en.business.dailyIncome.length > 0);
assert.ok(TRANSLATIONS.te.business.dailyIncome.length > 0);

// Dispatcher check for metricFocus forwarding & non-auto-submit
async function runQrBusinessDispatchChecks() {
  let receivedParams: unknown = null;
  const callbacks: VoiceNavigationCallbacks = {
    onOpenBalance: () => undefined,
    onOpenSendMoney: () => undefined,
    onOpenTransactionHistory: () => undefined,
    onOpenProfile: () => undefined,
    onOpenScanQR: () => undefined,
    onOpenBusinessSummary: (params) => {
      receivedParams = params;
    },
    onOpenManageAccounts: () => undefined,
    onOpenTutorial: () => undefined,
    onChangeLanguage: () => undefined,
    onSelectAccount: () => true,
    onShowHelp: () => undefined,
  };

  const outcome = await dispatchVoiceCommand(qExpEn, {
    language: 'en',
    callbacks,
    speak: () => undefined,
  });
  assert.equal(outcome.handled, true);
  assert.equal(outcome.navigatedTo, 'BusinessSummary');
  assert.equal(outcome.autoSubmittedTransfer, false);
  assert.deepEqual(receivedParams, {
    autoSpeak: true,
    period: 'today',
    metricFocus: 'expenses',
  });

  console.log('ALL_QR_BUSINESS_UNIT_TESTS_PASSED');
}

void runQrBusinessDispatchChecks();
