import type {
  BusinessSummaryResponse,
  BusinessTransactionItem,
} from '../../types/api';

export type BusinessMetricFocus =
  | 'all'
  | 'income'
  | 'expenses'
  | 'net_balance'
  | 'count';

/**
 * Extended daily business summary shape shared between Member 2's APIs
 * and Member 4's Business Dashboard & voice summary endpoints.
 */
export interface DailyBusinessSummary extends BusinessSummaryResponse {
  summary_date?: string;
  recent_transactions?: BusinessTransactionItem[];
}
