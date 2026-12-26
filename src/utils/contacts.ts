import { CallRecord, Contact } from '../types/call';
import { CONTACTS_LIST, INITIAL_CALL_HISTORY } from '../data/contacts';
import { sanitizePhoneNumber } from './dtmf';

const CONTACTS_STORAGE_KEY = 'my-dialer.contacts.v1';
const HISTORY_STORAGE_KEY = 'my-dialer.history.v1';

interface RawPickedContact {
  name?: string[];
  tel?: string[];
  email?: string[];
}

interface ContactsManagerAPI {
  select: (
    properties: Array<'name' | 'tel' | 'email'>,
    options?: { multiple?: boolean }
  ) => Promise<RawPickedContact[]>;
}

export function isContactPickerSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return 'contacts' in navigator && 'ContactsManager' in window;
}

export async function pickDeviceContacts(): Promise<Contact[]> {
  if (!isContactPickerSupported()) {
    throw new Error('Contact Picker API is not supported in this browser.');
  }
  const manager = (navigator as unknown as { contacts: ContactsManagerAPI }).contacts;
  const picked = await manager.select(['name', 'tel', 'email'], { multiple: true });

  const results: Contact[] = [];
  picked.forEach((entry, index) => {
    const rawPhone = entry.tel?.find((t) => sanitizePhoneNumber(t).length > 0);
    if (!rawPhone) return;
    const cleanName = entry.name?.find((n) => n.trim().length > 0)?.trim() || rawPhone.trim();
    const cleanEmail = entry.email?.find((e) => e.trim().length > 0)?.trim() || '—';
    results.push({
      id: `dev-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      phone: rawPhone.trim(),
      role: 'Device Contact',
      location: 'Phone',
      email: cleanEmail,
      isUserSaved: true,
    });
  });
  return results;
}

export function parseVCardFile(content: string): Contact[] {
  // Unfold folded lines per RFC 6350
  const unfolded = content.replace(/\r?\n[ \t]/g, '');
  const blocks = unfolded.split(/BEGIN:VCARD/i).slice(1);
  const parsed: Contact[] = [];

  blocks.forEach((block, index) => {
    const lines = block.split(/\r?\n/);
    let name = '';
    let phone = '';
    let email = '';
    let org = '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || /^END:VCARD$/i.test(line)) continue;
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).toUpperCase();
      const value = line.slice(colonIdx + 1).trim();
      if (!value) continue;

      if (key === 'FN' || key.startsWith('FN;')) {
        name = value;
      } else if (!name && (key === 'N' || key.startsWith('N;'))) {
        const parts = value.split(';').map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          name = `${parts[1]} ${parts[0]}`.trim();
        } else if (parts[0]) {
          name = parts[0];
        }
      } else if (!phone && (key === 'TEL' || key.startsWith('TEL;'))) {
        if (sanitizePhoneNumber(value).length > 0) {
          phone = value;
        }
      } else if (!email && (key === 'EMAIL' || key.startsWith('EMAIL;'))) {
        email = value;
      } else if (!org && (key === 'ORG' || key.startsWith('ORG;'))) {
        org = value.split(';')[0].trim();
      }
    }

    if (phone) {
      parsed.push({
        id: `vcf-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
        name: name || phone,
        phone,
        role: org || 'Imported Contact',
        location: 'Phone',
        email: email || '—',
        isUserSaved: true,
      });
    }
  });

  return parsed;
}

export function mergeContacts(existing: Contact[], incoming: Contact[]): Contact[] {
  const seenDigits = new Set(existing.map((c) => sanitizePhoneNumber(c.phone)));
  const additions: Contact[] = [];
  for (const item of incoming) {
    const key = sanitizePhoneNumber(item.phone);
    if (!key || seenDigits.has(key)) continue;
    seenDigits.add(key);
    additions.push(item);
  }
  return [...additions, ...existing];
}

export function loadSavedContacts(): Contact[] {
  if (typeof window === 'undefined') return CONTACTS_LIST;
  try {
    const raw = window.localStorage.getItem(CONTACTS_STORAGE_KEY);
    if (!raw) return CONTACTS_LIST;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as Contact[];
    return CONTACTS_LIST;
  } catch {
    return CONTACTS_LIST;
  }
}

export function saveContacts(contacts: Contact[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCallHistory(): CallRecord[] {
  if (typeof window === 'undefined') return INITIAL_CALL_HISTORY;
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return INITIAL_CALL_HISTORY;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as CallRecord[];
    return INITIAL_CALL_HISTORY;
  } catch {
    return INITIAL_CALL_HISTORY;
  }
}

export function saveCallHistory(history: CallRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}
