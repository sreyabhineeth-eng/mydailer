import { FormEvent, useMemo, useState } from 'react';
import { Check, Delete, Send, UserMinus, X } from 'lucide-react';
import { KEYPAD_KEYS, QUICK_REPLIES } from '../data/contacts';
import { CallControls, Contact, QuickMessageItem } from '../types/call';
import { buildSmsHref, buildTelHref, formatCallTimer, playDtmfTone } from '../utils/dtmf';
import {
  AddGlyph,
  CallerAvatarIcon,
  ContactGlyph,
  EndCallGlyph,
  KeypadGridGlyph,
  LoudGlyph,
  MessageGlyph,
  MuteMicGlyph,
  PauseGlyph,
  RecordGlyph,
} from './Icons';

type ActiveSheet = 'none' | 'add' | 'contact' | 'message';

interface ActiveCallScreenProps {
  caller: Contact;
  contacts: Contact[];
  participants: Contact[];
  callSeconds: number;
  recordSeconds: number;
  controls: CallControls;
  sentMessages: QuickMessageItem[];
  onToggleControl: (key: keyof CallControls) => void;
  onAddParticipant: (contact: Contact) => void;
  onRemoveParticipant: (contactId: string) => void;
  onSendMessage: (text: string) => void;
  onSendDtmf?: (digit: string) => void;
  onEndCall: () => void;
}

export function ActiveCallScreen({
  caller,
  contacts,
  participants,
  callSeconds,
  recordSeconds,
  controls,
  sentMessages,
  onToggleControl,
  onAddParticipant,
  onRemoveParticipant,
  onSendMessage,
  onSendDtmf,
  onEndCall,
}: ActiveCallScreenProps) {
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>('none');
  const [dtmfInput, setDtmfInput] = useState('');
  const [messageDraft, setMessageDraft] = useState('');

  const headerTitle = useMemo(() => {
    if (participants.length === 0) return caller.name;
    if (participants.length === 1) return `${caller.name} & ${participants[0].name.split(' ')[0]}`;
    return `${caller.name} +${participants.length}`;
  }, [caller.name, participants]);

  const availableContacts = useMemo(() => {
    const activeIds = new Set([caller.id, ...participants.map((p) => p.id)]);
    return contacts.filter((c) => !activeIds.has(c.id));
  }, [caller.id, contacts, participants]);

  const statusSegments = useMemo(() => {
    const segments: string[] = [];
    if (controls.paused) segments.push('On Hold');
    if (controls.recording) segments.push(`Recording ${formatCallTimer(recordSeconds)}`);
    if (controls.muted) segments.push('Muted');
    if (controls.loud && segments.length < 2) segments.push('Speaker');
    return segments;
  }, [controls.loud, controls.muted, controls.paused, controls.recording, recordSeconds]);

  const toggleSheet = (sheet: Exclude<ActiveSheet, 'none'>) => {
    setActiveSheet((prev) => (prev === sheet ? 'none' : sheet));
  };

  const handleDtmfPress = (digit: string) => {
    playDtmfTone(digit);
    onSendDtmf?.(digit);
    setDtmfInput((prev) => (prev + digit).slice(-18));
  };

  const handleMessageSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = messageDraft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setMessageDraft('');
  };

  return (
    <div className="screen-active-bg animate-screen-in relative flex h-full w-full flex-col justify-between overflow-hidden px-7 pb-10 pt-14 text-white select-none">
      {/* Subtle top sheen for faithful depth */}
      <div
        className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-[#d95eff]/28 blur-3xl"
        aria-hidden="true"
      />

      {/* Caller Header */}
      <header className="relative z-10 flex flex-col items-center pt-5 text-center">
        <div className="relative mb-5 flex h-[84px] w-[84px] items-center justify-center rounded-full border border-white/15 bg-white/[0.13] shadow-[0_12px_32px_rgba(24,14,72,0.28)] backdrop-blur-md">
          {controls.recording && !controls.paused && (
            <span
              className="pointer-events-none absolute -inset-1.5 rounded-full border border-[#ff6b6b]/55"
              aria-hidden="true"
            />
          )}
          <CallerAvatarIcon className="h-10 w-10 text-white" />
        </div>

        <h1 className="max-w-full truncate text-[22px] font-semibold tracking-[-0.01em] text-white">
          {headerTitle}
        </h1>

        <p
          className="mt-1.5 text-[13px] font-medium tracking-[0.04em] text-white/80 tabular-nums"
          aria-live="polite"
        >
          {formatCallTimer(callSeconds)}
        </p>

        {statusSegments.length > 0 && (
          <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[11px] font-medium text-white/65 tabular-nums">
            {statusSegments.map((seg, idx) => (
              <span key={seg} className="inline-flex items-center gap-2 whitespace-nowrap">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className={seg.startsWith('Recording') ? 'text-[#ffd0d0]' : ''}>{seg}</span>
              </span>
            ))}
          </p>
        )}
      </header>

      {/* Center Region: 2x3 Control Grid OR In-Call Keypad */}
      <main className="relative z-10 my-auto flex w-full flex-col justify-center py-6">
        {controls.keypadOpen ? (
          <div className="animate-screen-in mx-auto w-full max-w-[276px]">
            <div className="mb-4 flex min-h-[38px] items-center justify-between border-b border-white/25 px-1 pb-2">
              <span className="min-w-0 truncate text-[22px] font-medium tracking-[0.12em] text-white tabular-nums">
                {dtmfInput || '\u00A0'}
              </span>
              {dtmfInput && (
                <button
                  type="button"
                  onClick={() => setDtmfInput((prev) => prev.slice(0, -1))}
                  aria-label="Delete digit"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Delete className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 place-items-center gap-x-6 gap-y-3.5">
              {KEYPAD_KEYS.map((item) => (
                <button
                  key={item.digit}
                  type="button"
                  onClick={() => handleDtmfPress(item.digit)}
                  className="flex h-[58px] w-[58px] flex-col items-center justify-center rounded-full bg-white/[0.13] text-white backdrop-blur-sm transition-all duration-150 hover:bg-white/[0.22] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span className="text-[21px] leading-none font-medium tabular-nums">
                    {item.digit}
                  </span>
                  {item.letters && (
                    <span className="mt-0.5 text-[8px] font-medium tracking-[0.14em] text-white/65">
                      {item.letters}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto grid w-full max-w-[292px] grid-cols-3 gap-x-4 gap-y-8">
            <ControlButton
              label="Record"
              active={controls.recording}
              activeTone="record"
              onClick={() => onToggleControl('recording')}
              icon={<RecordGlyph className="h-[26px] w-[26px]" />}
            />
            <ControlButton
              label="Pause"
              active={controls.paused}
              onClick={() => onToggleControl('paused')}
              icon={<PauseGlyph className="h-[26px] w-[26px]" />}
            />
            <ControlButton
              label="Add"
              active={activeSheet === 'add'}
              onClick={() => toggleSheet('add')}
              icon={<AddGlyph className="h-[26px] w-[26px]" />}
            />
            <ControlButton
              label="Contact"
              active={activeSheet === 'contact'}
              onClick={() => toggleSheet('contact')}
              icon={<ContactGlyph className="h-[26px] w-[26px]" />}
            />
            <ControlButton
              label="Message"
              active={activeSheet === 'message'}
              onClick={() => toggleSheet('message')}
              icon={<MessageGlyph className="h-[26px] w-[26px]" />}
            />
            <ControlButton
              label="Mute"
              active={controls.muted}
              onClick={() => onToggleControl('muted')}
              icon={<MuteMicGlyph className="h-[26px] w-[26px]" />}
            />
          </div>
        )}
      </main>

      {/* Bottom 3-Item Horizontal Bar: Loud | End Call | Menu */}
      <footer className="relative z-10 mx-auto grid w-full max-w-[292px] grid-cols-3 items-center justify-items-center pt-2">
        <ControlButton
          label="Loud"
          active={controls.loud}
          onClick={() => onToggleControl('loud')}
          icon={<LoudGlyph className="h-[26px] w-[26px]" />}
          compact
        />

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={onEndCall}
            aria-label="End call"
            className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#ef4336] text-white shadow-[0_12px_28px_rgba(239,67,54,0.42)] transition-all duration-150 hover:bg-[#f64e41] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <EndCallGlyph className="h-[30px] w-[30px]" />
          </button>
          <span className="mt-2.5 text-[11px] font-medium whitespace-nowrap text-white/80">
            End Call
          </span>
        </div>

        <ControlButton
          label="Menu"
          active={controls.keypadOpen}
          onClick={() => {
            setActiveSheet('none');
            onToggleControl('keypadOpen');
          }}
          icon={<KeypadGridGlyph className="h-[24px] w-[24px]" />}
          compact
        />
      </footer>

      {/* Interactive Bottom Sheets for Add / Contact / Message */}
      {activeSheet !== 'none' && (
        <div
          className="absolute inset-0 z-30 flex items-end bg-[#050618]/55 backdrop-blur-[2px]"
          onClick={() => setActiveSheet('none')}
        >
          <div
            className="animate-sheet-up max-h-[72%] w-full overflow-y-auto rounded-t-[26px] border-t border-white/15 bg-[#121646]/95 px-5 pb-6 pt-3 text-white shadow-[0_-18px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={
              activeSheet === 'add'
                ? 'Add caller'
                : activeSheet === 'contact'
                  ? 'Caller details'
                  : 'Quick message'
            }
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />

            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-[15px] font-semibold text-white">
                {activeSheet === 'add'
                  ? 'Add to Call'
                  : activeSheet === 'contact'
                    ? 'Contact Info'
                    : 'Send Message'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveSheet('none')}
                aria-label="Close panel"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeSheet === 'add' && (
              <div className="space-y-4">
                {participants.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-medium text-white/55">On this call</p>
                    <ul className="divide-y divide-white/10">
                      {participants.map((p) => (
                        <li key={p.id} className="flex items-center justify-between py-2.5">
                          <div className="min-w-0 pr-3">
                            <p className="truncate text-[14px] font-medium text-white">{p.name}</p>
                            <p className="text-[12px] text-white/60 tabular-nums">{p.phone}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveParticipant(p.id)}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[12px] font-medium text-white/90 transition-colors hover:bg-[#ef4336]/80"
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <p className="mb-2 text-[11px] font-medium text-white/55">Available contacts</p>
                  {availableContacts.length === 0 ? (
                    <p className="py-4 text-center text-[13px] text-white/60">
                      Everyone in your contacts is on this call.
                    </p>
                  ) : (
                    <ul className="divide-y divide-white/10">
                      {availableContacts.map((person) => (
                        <li key={person.id} className="flex items-center justify-between py-2.5">
                          <div className="min-w-0 pr-3">
                            <p className="truncate text-[14px] font-medium text-white">
                              {person.name}
                            </p>
                            <p className="truncate text-[12px] text-white/60 tabular-nums">
                              {person.phone} · {person.role}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onAddParticipant(person);
                              setActiveSheet('none');
                            }}
                            className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#38c767] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#42d673]"
                          >
                            Merge
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {activeSheet === 'contact' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <CallerAvatarIcon className="h-6 w-6 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[16px] font-semibold text-white">{caller.name}</p>
                    <p className="truncate text-[13px] text-white/65">{caller.role}</p>
                  </div>
                </div>

                <dl className="divide-y divide-white/10 text-[13px]">
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-white/55">Mobile</dt>
                    <dd className="font-medium text-white tabular-nums">{caller.phone}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-white/55">Email</dt>
                    <dd className="truncate font-medium text-white">{caller.email}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-white/55">Location</dt>
                    <dd className="font-medium text-white">{caller.location}</dd>
                  </div>
                </dl>

                {buildTelHref(caller.phone) && (
                  <a
                    href={buildTelHref(caller.phone)}
                    className="flex h-11 w-full items-center justify-center rounded-xl bg-[#38d367] text-[13px] font-semibold text-white transition-colors hover:bg-[#44de72]"
                  >
                    Call via Phone App
                  </a>
                )}
              </div>
            )}

            {activeSheet === 'message' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  {QUICK_REPLIES.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => onSendMessage(reply)}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl bg-white/[0.08] px-3.5 py-2.5 text-left text-[13px] font-medium text-white/90 transition-colors hover:bg-white/[0.15]"
                    >
                      <span>{reply}</span>
                      <Send className="h-3.5 w-3.5 shrink-0 text-white/60" />
                    </button>
                  ))}
                </div>

                <form onSubmit={handleMessageSubmit} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={messageDraft}
                    onChange={(e) => setMessageDraft(e.target.value)}
                    placeholder={`Message ${caller.name.split(' ')[0]}...`}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 text-[13px] text-white placeholder-white/45 outline-none focus:border-white/45"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#1e268f] transition-transform hover:bg-white/90 active:scale-95"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>

                {buildSmsHref(caller.phone, messageDraft) && (
                  <a
                    href={buildSmsHref(caller.phone, messageDraft)}
                    className="flex h-10 w-full items-center justify-center rounded-xl border border-white/20 bg-white/[0.08] text-[12px] font-medium text-white/90 transition-colors hover:bg-white/[0.15]"
                  >
                    Open in SMS App
                  </a>
                )}

                {sentMessages.length > 0 && (
                  <div className="border-t border-white/10 pt-3">
                    <p className="mb-2 text-[11px] font-medium text-white/55">Sent</p>
                    <ul className="space-y-1.5">
                      {sentMessages.slice(-3).map((msg) => (
                        <li
                          key={msg.id}
                          className="flex items-center justify-between gap-2 text-[12px] text-white/80"
                        >
                          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#49df78]" />
                            <span className="truncate">{msg.text}</span>
                          </span>
                          <span className="shrink-0 text-[11px] text-white/50 tabular-nums">
                            {msg.sentAt}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface ControlButtonProps {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  activeTone?: 'default' | 'record';
  compact?: boolean;
  onClick: () => void;
}

function ControlButton({
  label,
  icon,
  active,
  activeTone = 'default',
  compact = false,
  onClick,
}: ControlButtonProps) {
  const activeStyle =
    activeTone === 'record'
      ? 'bg-[#ef4336]/90 text-white shadow-[0_0_24px_rgba(239,67,54,0.48)] ring-2 ring-[#ff9a92]/60'
      : 'bg-white text-[#1f2c9e] shadow-[0_6px_22px_rgba(255,255,255,0.28)]';

  const idleStyle = 'bg-transparent text-white/95 hover:bg-white/[0.12] active:bg-white/[0.2]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="group flex flex-col items-center justify-center rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      <span
        className={`flex items-center justify-center rounded-full transition-all duration-150 ${
          compact ? 'h-[52px] w-[52px]' : 'h-[56px] w-[56px]'
        } ${active ? activeStyle : idleStyle}`}
      >
        {icon}
      </span>
      <span
        className={`mt-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
          active ? 'text-white' : 'text-white/75 group-hover:text-white'
        }`}
      >
        {label}
      </span>
    </button>
  );
}
