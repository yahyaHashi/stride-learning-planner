export type ConnectionSummary = {
  id: string;
  provider: 'coursera' | 'udemy';
  status: 'connected' | 'paused' | 'error' | 'disconnected';
  last_synced_at: string | null;
};
