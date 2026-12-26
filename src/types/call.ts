export type ScreenId = 'dialer' | 'calling' | 'active';

export interface Contact {
  id: string;
  name: string;
  phone: string;
  role: string;
  location: string;
  email: string;
  isUserSaved?: boolean;
}

export interface CallRecord {
  id: string;
  name: string;
  phone: string;
  direction: 'outgoing' | 'incoming' | 'missed';
  durationSec: number;
  timestamp: string;
}

export interface QuickMessageItem {
  id: string;
  text: string;
  sentAt: string;
}

export interface CallControls {
  recording: boolean;
  paused: boolean;
  muted: boolean;
  loud: boolean;
  keypadOpen: boolean;
}
