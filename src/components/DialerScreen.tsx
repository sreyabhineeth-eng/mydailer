import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Delete,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { KEYPAD_KEYS, PRIMARY_CALLER } from '../data/contacts';
import { CallRecord, Contact } from '../types/call';
import {
  isContactPickerSupported,
  parseVCardFile,
  pickDeviceContacts,
} from '../utils/contacts';
import {
  formatCallTimer,
  formatPhoneDisplay,
  launchNativeCall,
  playDtmfTone,
  sanitizePhoneNumber,
} from '../utils/dtmf';
import {
  AnswerCallGlyph,
  CallerAvatarIcon,
  ContactGlyph,
  HistoryGlyph,
  KeypadGridGlyph,
} from './Icons';

type DialerTab = 'history' | 'keypad' | 'contacts';

interface DialerScreenProps {
  contacts: Contact[];
  history: CallRecord[];
  isNativeApp: boolean;
  isDefaultDialer: boolean;
  onRequestDefaultDialer: () => void;
  onSyncNativeContacts: () => Promise<number>;
  onStartCall: (contact: Contact) => void;
  onImportContacts: (imported: Contact[]) => number;
  onAddContact: (contact: Contact) => void;
  onDeleteContact: (contactId: string) => void;
}

export function DialerScreen({
  contacts,
  history,
  isNativeApp,
  isDefaultDialer,
  onRequestDefaultDialer,
  onSyncNativeContacts,
  onStartCall,
  onImportContacts,
  onAddContact,
  onDeleteContact,
}: DialerScreenProps) {
  const [tab, setTab] = useState<DialerTab>('keypad');
  const [dialValue, setDialValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pickerSupported = useMemo(() => isContactPickerSupported(), []);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    const digits = q.replace(/\D/g, '');
    return contacts.filter((person) => {
      if (person.name.toLowerCase().includes(q)) return true;
      if (digits && person.phone.replace(/\D/g, '').includes(digits)) return true;
      return person.phone.toLowerCase().includes(q);
    });
  }, [contacts, searchQuery]);

  useEffect(() => {
    if (tab !== 'keypad' || addOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9*#]$/.test(e.key)) {
        playDtmfTone(e.key);
        setDialValue((prev) => (prev + e.key).slice(0, 20));
      } else if (e.key === 'Backspace') {
        setDialValue((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && dialValue.trim()) {
        handleDialSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleDigit = (digit: string) => {
    playDtmfTone(digit);
    setDialValue((prev) => (prev + digit).slice(0, 20));
  };

  const handleDialSubmit = () => {
    const cleaned = dialValue.trim();
    if (!cleaned) {
      const target = contacts[0] || PRIMARY_CALLER;
      if (!isNativeApp) launchNativeCall(target.phone);
      onStartCall(target);
      return;
    }
    const sanitized = sanitizePhoneNumber(cleaned);
    if (sanitized && !isNativeApp) {
      launchNativeCall(sanitized);
    }
    const matched = contacts.find(
      (c) => c.phone.replace(/\D/g, '') === cleaned.replace(/\D/g, '')
    );
    if (matched) {
      onStartCall(matched);
      return;
    }
    onStartCall({
      id: `dial-${Date.now()}`,
      name: formatPhoneDisplay(cleaned),
      phone: cleaned,
      role: 'Direct Dial',
      location: 'Unknown',
      email: 'Not in contacts',
    });
  };

  const handlePickFromDevice = async () => {
    setStatusNote(null);
    if (isNativeApp) {
      try {
        const count = await onSyncNativeContacts();
        setStatusNote(
          count > 0
            ? `Synced ${count} phone contact${count === 1 ? '' : 's'}.`
            : 'No new phone contacts found or permission denied.'
        );
      } catch {
        setStatusNote('Please allow Contacts permission to sync your phonebook.');
      }
      return;
    }
    if (!pickerSupported) {
      setStatusNote(
        'Direct contact access is only allowed in Android Chrome. Use Import .vcf or + Add below.'
      );
      return;
    }
    try {
      const picked = await pickDeviceContacts();
      if (picked.length === 0) {
        setStatusNote('No contacts with phone numbers were selected.');
        return;
      }
      const addedCount = onImportContacts(picked);
      setStatusNote(
        addedCount > 0
          ? `Added ${addedCount} contact${addedCount === 1 ? '' : 's'} from your phone.`
          : 'Those contacts are already in your list.'
      );
    } catch {
      setStatusNote('Contact selection was cancelled or unavailable.');
    }
  };

  const handleVCardChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseVCardFile(text);
      if (parsed.length === 0) {
        setStatusNote('No valid phone contacts found in that .vcf file.');
        return;
      }
      const addedCount = onImportContacts(parsed);
      setStatusNote(
        addedCount > 0
          ? `Imported ${addedCount} contact${addedCount === 1 ? '' : 's'} from ${file.name}.`
          : 'All contacts in that file are already saved.'
      );
    } catch {
      setStatusNote('Could not read that .vcf file.');
    }
  };

  const handleCreateContact = (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    const phone = newPhone.trim();
    if (!sanitizePhoneNumber(phone)) {
      setStatusNote('Please enter a valid phone number.');
      return;
    }
    onAddContact({
      id: `user-${Date.now()}`,
      name: name || phone,
      phone,
      role: 'Saved Contact',
      location: 'Phone',
      email: newEmail.trim() || '—',
      isUserSaved: true,
    });
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setAddOpen(false);
    setStatusNote(`Saved ${name || phone}.`);
  };

  return (
    <div className="screen-dialer-bg animate-screen-in relative flex h-full w-full flex-col justify-between overflow-hidden px-7 pb-8 pt-12 text-white select-none">
      {isNativeApp && !isDefaultDialer && (
        <button
          type="button"
          onClick={onRequestDefaultDialer}
          className="mb-2 flex min-h-[38px] w-full items-center justify-center rounded-xl border border-white/25 bg-white/[0.12] px-3 text-[12px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2]"
        >
          Set as Default Phone App
        </button>
      )}

      {/* Main Area */}
      {tab === 'keypad' && (
        <div className="flex flex-1 flex-col justify-between">
          {/* Number Display */}
          <div className="flex flex-col justify-end pt-10">
            <div className="flex min-h-[48px] items-center justify-between border-b border-white/35 pb-2.5">
              <span className="min-w-0 flex-1 truncate text-center text-[26px] font-medium tracking-[0.06em] text-white tabular-nums">
                {dialValue ? formatPhoneDisplay(dialValue) : '\u00A0'}
              </span>
              {dialValue && (
                <button
                  type="button"
                  onClick={() => setDialValue((prev) => prev.slice(0, -1))}
                  aria-label="Delete last digit"
                  className="ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <Delete className="h-4.5 w-4.5" />
                </button>
              )}
            </div>
          </div>

          {/* 3x4 Translucent Glass Keypad */}
          <div className="my-auto py-5">
            <div className="mx-auto grid w-full max-w-[276px] grid-cols-3 place-items-center gap-x-5 gap-y-4">
              {KEYPAD_KEYS.map((item) => (
                <button
                  key={item.digit}
                  type="button"
                  onClick={() => handleDigit(item.digit)}
                  className="flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full bg-white/[0.11] text-white backdrop-blur-md transition-all duration-150 hover:bg-white/[0.2] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span className="text-[24px] leading-none font-normal tabular-nums">
                    {item.digit}
                  </span>
                  <span className="mt-1 h-2.5 text-[8px] leading-none font-medium tracking-[0.16em] text-white/55">
                    {item.letters}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Large Green Call Button */}
          <div className="flex justify-center pb-5 pt-2">
            <button
              type="button"
              onClick={handleDialSubmit}
              aria-label="Start call"
              className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#38d367] text-white shadow-[0_12px_30px_rgba(56,211,103,0.42)] transition-all duration-150 hover:bg-[#44de72] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <AnswerCallGlyph className="h-7 w-7" />
            </button>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="flex min-h-0 flex-1 flex-col pt-3 pb-4">
          <div className="mb-4 flex items-baseline justify-between border-b border-white/15 pb-3">
            <h1 className="text-[20px] font-semibold tracking-tight text-white">Recent Calls</h1>
            <span className="text-[12px] text-white/60 tabular-nums">{history.length} calls</span>
          </div>

          <ul className="min-h-0 flex-1 divide-y divide-white/10 overflow-y-auto pr-1">
            {history.map((item) => {
              const Icon =
                item.direction === 'missed'
                  ? PhoneMissed
                  : item.direction === 'incoming'
                    ? PhoneIncoming
                    : PhoneOutgoing;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isNativeApp) launchNativeCall(item.phone);
                      const found = contacts.find((c) => c.phone === item.phone);
                      onStartCall(
                        found || {
                          id: item.id,
                          name: item.name,
                          phone: item.phone,
                          role: 'Recent Caller',
                          location: 'Saved',
                          email: '—',
                        }
                      );
                    }}
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3 text-left transition-opacity hover:opacity-85"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 ${
                          item.direction === 'missed' ? 'text-[#ff766b]' : 'text-white/80'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-[14px] font-medium ${
                            item.direction === 'missed' ? 'text-[#ff9c94]' : 'text-white'
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="truncate text-[11px] text-white/55 tabular-nums">
                          {item.timestamp}
                          {item.durationSec > 0 ? ` · ${formatCallTimer(item.durationSec)}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#38d367]/18 text-[#4ee17b]">
                      <AnswerCallGlyph className="h-4 w-4" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {tab === 'contacts' && (
        <div className="flex min-h-0 flex-1 flex-col pt-3 pb-4">
          <div className="mb-3 flex items-center justify-between border-b border-white/15 pb-3">
            <div>
              <h1 className="text-[20px] font-semibold tracking-tight text-white">Contacts</h1>
              <p className="text-[11px] text-white/55 tabular-nums">{contacts.length} saved</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusNote(null);
                setAddOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-white/14 px-3 text-[12px] font-medium text-white transition-colors hover:bg-white/24 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {/* Real Device Contact Import Controls */}
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePickFromDevice}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white/[0.12] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.2] whitespace-nowrap"
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" />
              <span>From Phone</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusNote(null);
                fileInputRef.current?.click();
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white/[0.12] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.2] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>Import .vcf</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".vcf,text/vcard,text/x-vcard"
              onChange={handleVCardChange}
              className="hidden"
              aria-hidden="true"
            />
          </div>

          {statusNote && (
            <div className="mb-3 flex items-start justify-between gap-2 rounded-xl bg-white/[0.08] px-3 py-2 text-[11px] leading-snug text-white/85">
              <span>{statusNote}</span>
              <button
                type="button"
                onClick={() => setStatusNote(null)}
                aria-label="Dismiss message"
                className="shrink-0 text-white/55 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Search */}
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or number"
              className="h-9 w-full rounded-xl border border-white/12 bg-white/[0.06] pl-8 pr-3 text-[12px] text-white placeholder-white/45 outline-none focus:border-white/35"
            />
          </div>

          <ul className="min-h-0 flex-1 divide-y divide-white/10 overflow-y-auto pr-1">
            {filteredContacts.length === 0 ? (
              <li className="py-8 text-center text-[12px] text-white/55">
                No matching contacts found.
              </li>
            ) : (
              filteredContacts.map((person) => (
                <li key={person.id} className="flex items-center gap-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isNativeApp) launchNativeCall(person.phone);
                      onStartCall(person);
                    }}
                    className="flex min-h-[48px] min-w-0 flex-1 items-center justify-between gap-3 text-left transition-opacity hover:opacity-85"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white">
                        <CallerAvatarIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-white">{person.name}</p>
                        <p className="truncate text-[11px] text-white/60 tabular-nums">
                          {person.phone} · {person.role}
                        </p>
                      </div>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#38d367]/18 text-[#4ee17b]">
                      <AnswerCallGlyph className="h-4 w-4" />
                    </span>
                  </button>

                  {person.isUserSaved && (
                    <button
                      type="button"
                      onClick={() => onDeleteContact(person.id)}
                      aria-label={`Delete ${person.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/40 transition-colors hover:bg-white/10 hover:text-[#ff877e]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {/* Bottom 3-item Nav Bar: History | Menu | Contact */}
      <nav className="mx-auto grid w-full max-w-[276px] grid-cols-3 items-center justify-items-center pt-2">
        <DialerNavButton
          label="History"
          active={tab === 'history'}
          onClick={() => setTab('history')}
          icon={<HistoryGlyph className="h-5 w-5" />}
        />
        <DialerNavButton
          label="Menu"
          active={tab === 'keypad'}
          onClick={() => setTab('keypad')}
          icon={<KeypadGridGlyph className="h-5 w-5" />}
        />
        <DialerNavButton
          label="Contact"
          active={tab === 'contacts'}
          onClick={() => setTab('contacts')}
          icon={<ContactGlyph className="h-5 w-5" />}
        />
      </nav>

      {/* Add Contact Sheet */}
      {addOpen && (
        <div
          className="absolute inset-0 z-30 flex items-end bg-[#050618]/65 backdrop-blur-[2px]"
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleCreateContact}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-up w-full rounded-t-[26px] border-t border-white/15 bg-[#121646]/95 px-5 pb-6 pt-3 text-white shadow-[0_-18px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-[15px] font-semibold">Add Contact</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name"
                className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.08] px-3.5 text-[13px] text-white placeholder-white/45 outline-none focus:border-white/45"
              />
              <input
                type="tel"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Phone number"
                className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.08] px-3.5 text-[13px] text-white placeholder-white/45 outline-none focus:border-white/45 tabular-nums"
              />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email (optional)"
                className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.08] px-3.5 text-[13px] text-white placeholder-white/45 outline-none focus:border-white/45"
              />
              <button
                type="submit"
                className="mt-1 h-11 w-full rounded-xl bg-[#38d367] text-[13px] font-semibold text-white transition-colors hover:bg-[#44de72]"
              >
                Save Contact
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface DialerNavButtonProps {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

function DialerNavButton({ label, icon, active, onClick }: DialerNavButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[48px] min-w-[64px] flex-col items-center justify-center gap-1.5 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
        active ? 'text-white' : 'text-white/50 hover:text-white/80'
      }`}
    >
      {icon}
      <span className="text-[11px] font-medium whitespace-nowrap">{label}</span>
    </button>
  );
}
