import { BusinessSummaryResponse } from '../../types';

/**
 * Extended daily business summary shape expected once Member 2 adds
 * today's date filtering and Member 4 builds the business dashboard.
 */
export interface DailyBusinessSummary extends BusinessSummaryResponse {
  summary_date?: string;
}
