const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

let audioCtx: AudioContext | null = null;

export function playDtmfTone(key: string): void {
  const freqs = DTMF_FREQS[key];
  if (!freqs || typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    gain.connect(audioCtx.destination);

    const oscA = audioCtx.createOscillator();
    const oscB = audioCtx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(freqs[0], now);
    oscB.frequency.setValueAtTime(freqs[1], now);
    oscA.connect(gain);
    oscB.connect(gain);
    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 0.15);
    oscB.stop(now + 0.15);
  } catch {
    // Ignore audio restrictions silently
  }
}

export function formatCallTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatPhoneDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.slice(0, 22);
}

export function sanitizePhoneNumber(raw: string): string {
  return raw.replace(/[^0-9+*#]/g, '');
}

export function buildTelHref(phone: string): string {
  const sanitized = sanitizePhoneNumber(phone);
  return sanitized ? `tel:${sanitized}` : '';
}

export function buildSmsHref(phone: string, body?: string): string {
  const sanitized = sanitizePhoneNumber(phone);
  if (!sanitized) return '';
  if (!body || !body.trim()) return `sms:${sanitized}`;
  return `sms:${sanitized}?body=${encodeURIComponent(body.trim())}`;
}

export function launchNativeCall(phone: string): void {
  const href = buildTelHref(phone);
  if (!href || typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = href;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

