import { TRANSLATIONS } from '../../i18n/translations';
import type {
  AppLanguage,
  BusinessSummaryResponse,
  BusinessTransactionItem,
} from '../../types/api';
import { formatAmountForSpeech } from '../../utils/validation';
import type { BusinessMetricFocus } from './types';

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const SUCCESS_STATUSES = new Set(['completed', 'success']);

/**
 * Returns the local Indian Standard Time (Asia/Kolkata, UTC+05:30) date string
 * in YYYY-MM-DD format consistently across web, iOS, Android, and Node tests.
 */
export function getIndianLocalDateString(referenceDate: Date = new Date()): string {
  const istMillis = referenceDate.getTime() + IST_OFFSET_MS;
  const istDate = new Date(istMillis);
  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameIndianLocalDate(
  isoTimestamp: string,
  targetIstDate: string
): boolean {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  return getIndianLocalDateString(parsed) === targetIstDate;
}

export function formatTimeInIST(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return isoTimestamp;
  }
  const istDate = new Date(parsed.getTime() + IST_OFFSET_MS);
  const hours24 = istDate.getUTCHours();
  const minutes = String(istDate.getUTCMinutes()).padStart(2, '0');
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${suffix} IST`;
}

export interface CalculatedDailyTotals {
  totalIncome: string;
  totalExpenses: string;
  netBalance: string;
  incomeTransactions: number;
  expenseTransactions: number;
  transactionCount: number;
}

/**
 * Pure daily aggregator using integer paise arithmetic to avoid rounding drift.
 * Excludes non-successful transactions (failed/pending), deduplicates by transaction_id,
 * and filters strictly to the requested IST calendar date and optional accountId.
 */
export function calculateDailyBusinessTotals(
  transactions: Array<BusinessTransactionItem & { account_id?: string }>,
  targetIstDate: string,
  targetAccountId?: string
): CalculatedDailyTotals {
  const seen = new Set<string>();
  let incomePaise = 0;
  let expensePaise = 0;
  let incomeTransactions = 0;
  let expenseTransactions = 0;

  for (const tx of transactions) {
    if (!tx.transaction_id || seen.has(tx.transaction_id)) {
      continue;
    }
    if (
      targetAccountId &&
      tx.account_id &&
      tx.account_id !== targetAccountId
    ) {
      continue;
    }
    if (!isSameIndianLocalDate(tx.created_at, targetIstDate)) {
      continue;
    }

    const normalizedStatus = (tx.status || '').trim().toLowerCase();
    if (!SUCCESS_STATUSES.has(normalizedStatus)) {
      continue;
    }

    const numeric = Number.parseFloat(tx.amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      continue;
    }

    seen.add(tx.transaction_id);
    const paise = Math.round(numeric * 100);
    if (tx.direction === 'incoming') {
      incomePaise += paise;
      incomeTransactions += 1;
    } else if (tx.direction === 'outgoing') {
      expensePaise += paise;
      expenseTransactions += 1;
    }
  }

  const netPaise = incomePaise - expensePaise;
  return {
    totalIncome: (incomePaise / 100).toFixed(2),
    totalExpenses: (expensePaise / 100).toFixed(2),
    netBalance: (netPaise / 100).toFixed(2),
    incomeTransactions,
    expenseTransactions,
    transactionCount: incomeTransactions + expenseTransactions,
  };
}

function formatNetAmountForSpeech(
  netBalance: string,
  language: AppLanguage
): string {
  const numeric = Number.parseFloat(netBalance);
  if (Number.isNaN(numeric)) {
    return formatAmountForSpeech('0', language);
  }
  if (numeric < 0) {
    const absSpeech = formatAmountForSpeech(Math.abs(numeric), language);
    return language === 'te' ? `మైనస్ ${absSpeech}` : `minus ${absSpeech}`;
  }
  return formatAmountForSpeech(numeric, language);
}

/**
 * Generates localized Telugu or English speech narration for the daily or
 * all-time Business Summary using the shared TRANSLATIONS resource.
 */
export function buildBusinessSummarySpeech(
  summary: BusinessSummaryResponse,
  language: AppLanguage,
  metricFocus: BusinessMetricFocus = 'all'
): string {
  const b = TRANSLATIONS[language].business;
  const isDailyScope = Boolean(
    summary.period === 'today' ||
      summary.summary_date ||
      summary.date ||
      summary.today_income !== undefined
  );

  const incomeValue = summary.today_income ?? summary.total_income;
  const expenseValue = summary.today_expenses ?? summary.total_expenses;
  const netBalanceValue =
    summary.net_balance ??
    (
      Number.parseFloat(incomeValue || '0') -
      Number.parseFloat(expenseValue || '0')
    ).toFixed(2);
  const totalTxCount =
    summary.transaction_count ??
    summary.income_transactions + summary.expense_transactions;

  const incomeLabel = isDailyScope ? b.dailyIncome : b.allTimeIncome;
  const expenseLabel = isDailyScope ? b.dailyExpenses : b.allTimeExpenses;

  const incomeSentence = `${incomeLabel}: ${formatAmountForSpeech(
    incomeValue,
    language
  )}.`;
  const expenseSentence = `${expenseLabel}: ${formatAmountForSpeech(
    expenseValue,
    language
  )}.`;
  const netSentence = `${b.netBalance}: ${formatNetAmountForSpeech(
    netBalanceValue,
    language
  )}.`;
  const countSentence = `${b.transactionCount}: ${totalTxCount}.`;

  if (metricFocus === 'income') {
    return `${summary.business_name}. ${incomeSentence} ${netSentence}`;
  }
  if (metricFocus === 'expenses') {
    return `${summary.business_name}. ${expenseSentence} ${netSentence}`;
  }
  if (metricFocus === 'net_balance') {
    return `${summary.business_name}. ${netSentence} ${incomeSentence} ${expenseSentence}`;
  }
  if (metricFocus === 'count') {
    return `${summary.business_name}. ${countSentence} ${incomeSentence} ${expenseSentence}`;
  }

  const prefix = isDailyScope
    ? `${b.todaySpeechPrefix} ${summary.business_name}.`
    : `${b.screenTitle}: ${summary.business_name}.`;

  return `${prefix} ${incomeSentence} ${expenseSentence} ${netSentence} ${countSentence}`;
}
