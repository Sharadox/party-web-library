/** A row of `selectPartySummaries`. */
export interface PartySummaryRow {
  id: string;
  name: string;
  email: string | null;
  company: boolean;
  client: boolean;
  supplier: boolean;
  referrer: boolean;
  linked: boolean;
}
