import { Contact } from '../types/call';

export interface NativeCallSnapshot {
  state: 'ringing' | 'dialing' | 'active' | 'holding' | 'disconnected';
  number?: string;
  name?: string;
  connectTimeMs?: number;
  muted?: boolean;
  speaker?: boolean;
  onHold?: boolean;
}

interface PluginListenerHandle {
  remove: () => Promise<void>;
}

interface NativeDialerPluginAPI {
  isDefaultDialer: () => Promise<{ isDefault: boolean }>;
  requestDefaultDialer: () => Promise<{ isDefault: boolean }>;
  getContacts: () => Promise<{ contacts: Contact[] }>;
  placeCall: (options: { number: string }) => Promise<{ placed: boolean; usedInCallService: boolean }>;
  getActiveCall: () => Promise<{ hasCall: boolean; call?: NativeCallSnapshot }>;
  answerCall: () => Promise<void>;
  endCall: () => Promise<void>;
  setMuted: (options: { muted: boolean }) => Promise<void>;
  setSpeaker: (options: { enabled: boolean }) => Promise<void>;
  setHold: (options: { hold: boolean }) => Promise<void>;
  sendDtmf: (options: { digit: string }) => Promise<void>;
  addListener: (
    eventName: 'callStateChanged' | 'defaultDialerChanged',
    callback: (data: NativeCallSnapshot & { isDefault?: boolean }) => void
  ) => Promise<PluginListenerHandle>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    NativeDialer?: NativeDialerPluginAPI;
  };
}

export function getNativeDialer(): NativeDialerPluginAPI | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.NativeDialer ?? null;
}

export function isNativeDialerAvailable(): boolean {
  return getNativeDialer() !== null;
}
