export type Tab = {
  id: string;
  url: string;
  title: string;
  refreshInterval: number; // seconds, 0 = off
  isLoading: boolean;
};

export const DEFAULT_URL = 'https://www.google.com';
export const REFRESH_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '30s', value: 30 },
  { label: '1m', value: 60 },
  { label: '2m', value: 120 },
  { label: '5m', value: 300 },
];
