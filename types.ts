
export interface ExpenseRecord {
  id: string;
  transactionDate: string;
  item: string;
  amount: number;
  requestDate: string | null; // Nullable if not requested yet
  payoutDate: string | null;
  attachmentName?: string;
  attachmentData?: string; // base64
  status: 'to_request' | 'pending' | 'paid';
}

export type FilterType = 'all' | 'to_request' | 'pending' | 'paid';
