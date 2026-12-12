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

export interface DailyBusinessSummary extends BusinessSummaryResponse {
  summary_date?: string;
  recent_transactions?: BusinessTransactionItem[];
}
