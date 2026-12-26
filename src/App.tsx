import { useCallback, useEffect, useState } from 'react';
import { ActiveCallScreen } from './components/ActiveCallScreen';
import { CallingScreen } from './components/CallingScreen';
import { DialerScreen } from './components/DialerScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PRIMARY_CALLER } from './data/contacts';
import { CallControls, CallRecord, Contact, QuickMessageItem, ScreenId } from './types/call';
import {
  loadCallHistory,
  loadSavedContacts,
  mergeContacts,
  saveCallHistory,
  saveContacts,
} from './utils/contacts';

const DEFAULT_CONTROLS: CallControls = {
  recording: false,
  paused: false,
  muted: false,
  loud: false,
  keypadOpen: false,
};

const SCREEN_NAV: Array<{ id: ScreenId; index: string; label: string }> = [
  { id: 'dialer', index: '01.', label: 'Dialer' },
  { id: 'calling', index: '02.', label: 'Calling' },
  { id: 'active', index: '03.', label: 'Active In-Call' },
];

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('dialer');
  const [contacts, setContacts] = useState<Contact[]>(() => loadSavedContacts());
  const [caller, setCaller] = useState<Contact>(() => loadSavedContacts()[0] || PRIMARY_CALLER);
  const [participants, setParticipants] = useState<Contact[]>([]);
  const [controls, setControls] = useState<CallControls>(DEFAULT_CONTROLS);
  const [callSeconds, setCallSeconds] = useState<number>(14);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [history, setHistory] = useState<CallRecord[]>(() => loadCallHistory());
  const [sentMessages, setSentMessages] = useState<QuickMessageItem[]>([]);

  useEffect(() => {
    saveContacts(contacts);
  }, [contacts]);

  useEffect(() => {
    saveCallHistory(history);
  }, [history]);

  // Live ticking call timer on Screen 3 (pauses when Hold/Pause is toggled on)
  useEffect(() => {
    if (screen !== 'active' || controls.paused) return;
    const id = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
      if (controls.recording) {
        setRecordSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, controls.paused, controls.recording]);

  const handleToggleControl = useCallback((key: keyof CallControls) => {
    setControls((prev) => {
      const nextValue = !prev[key];
      if (key === 'recording' && !nextValue) {
        setRecordSeconds(0);
      }
      return { ...prev, [key]: nextValue };
    });
  }, []);

  const handleStartCall = useCallback((contact: Contact) => {
    setCaller(contact);
    setParticipants([]);
    setControls(DEFAULT_CONTROLS);
    setCallSeconds(0);
    setRecordSeconds(0);
    setScreen('calling');
  }, []);

  const handleAcceptCall = useCallback(() => {
    setCallSeconds(0);
    setRecordSeconds(0);
    setScreen('active');
  }, []);

  const handleEndCall = useCallback(() => {
    const newRecord: CallRecord = {
      id: `call-${Date.now()}`,
      name: caller.name,
      phone: caller.phone,
      direction: screen === 'calling' ? 'missed' : 'outgoing',
      durationSec: screen === 'active' ? callSeconds : 0,
      timestamp: 'Just now',
    };
    setHistory((prev) => [newRecord, ...prev]);
    setParticipants([]);
    setControls(DEFAULT_CONTROLS);
    setRecordSeconds(0);
    setScreen('dialer');
  }, [caller.name, caller.phone, callSeconds, screen]);

  const handleAddParticipant = useCallback((contact: Contact) => {
    setParticipants((prev) =>
      prev.some((item) => item.id === contact.id) ? prev : [...prev, contact]
    );
  }, []);

  const handleRemoveParticipant = useCallback((contactId: string) => {
    setParticipants((prev) => prev.filter((item) => item.id !== contactId));
  }, []);

  const handleSendMessage = useCallback((text: string) => {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setSentMessages((prev) => [
      ...prev,
      { id: `msg-${Date.now()}`, text, sentAt: formattedTime },
    ]);
  }, []);

  const handleImportContacts = useCallback(
    (incoming: Contact[]): number => {
      const merged = mergeContacts(contacts, incoming);
      const added = merged.length - contacts.length;
      if (added > 0) {
        setContacts(merged);
      }
      return added;
    },
    [contacts]
  );

  const handleAddContact = useCallback((contact: Contact) => {
    setContacts((prev) => [contact, ...prev]);
  }, []);

  const handleDeleteContact = useCallback((contactId: string) => {
    setContacts((prev) => prev.filter((item) => item.id !== contactId));
  }, []);

  const handleSwitchScreen = useCallback((target: ScreenId) => {
    if (target === 'active' && screen !== 'active') {
      setControls(DEFAULT_CONTROLS);
      setRecordSeconds(0);
      setCallSeconds(0);
    }
    setScreen(target);
  }, [screen]);

  return (
    <div className="stage-backdrop flex min-h-[100dvh] w-full items-center justify-center md:px-10 md:py-8">
      <div className="flex h-[100dvh] w-full items-center justify-center md:h-auto md:max-w-[920px] md:gap-16 lg:gap-24">
        {/* Quiet desktop-only screen navigation echoing the reference typography */}
        <aside className="hidden w-[250px] shrink-0 flex-col md:flex">
          <h2 className="bg-gradient-to-r from-[#588dff] via-[#7c66ff] to-[#be5bff] bg-clip-text text-[32px] leading-tight font-semibold tracking-tight text-transparent">
            My Dialer
          </h2>
          <p className="mt-1 text-[16px] font-normal text-white/60">Mobile user interface</p>

          <nav className="mt-10 flex flex-col gap-1 border-t border-white/10 pt-6" aria-label="Screens">
            {SCREEN_NAV.map((item) => {
              const isCurrent = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchScreen(item.id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center gap-3 border-b border-white/[0.06] py-2.5 text-left text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 ${
                    isCurrent
                      ? 'font-semibold text-white'
                      : 'font-normal text-white/45 hover:text-white/80'
                  }`}
                >
                  <span className="w-6 text-[12px] text-white/40 tabular-nums">{item.index}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <PWAInstallButton variant="desktop" />
        </aside>

        {/* Active Mobile Viewport */}
        <div className="relative h-[100dvh] w-full overflow-hidden bg-[#090b2a] md:h-[min(780px,90dvh)] md:w-[375px] md:shrink-0 md:rounded-[28px] md:border md:border-white/[0.12] md:shadow-[0_32px_90px_rgba(0,0,0,0.72),0_0_60px_rgba(123,58,255,0.18)]">
          <div className="pointer-events-none absolute right-4 top-4 z-20 md:hidden">
            <div className="pointer-events-auto">
              <PWAInstallButton variant="mobile" />
            </div>
          </div>

          {screen === 'dialer' && (
            <DialerScreen
              contacts={contacts}
              history={history}
              onStartCall={handleStartCall}
              onImportContacts={handleImportContacts}
              onAddContact={handleAddContact}
              onDeleteContact={handleDeleteContact}
            />
          )}

          {screen === 'calling' && (
            <CallingScreen
              caller={caller}
              controls={controls}
              onToggleControl={handleToggleControl}
              onAccept={handleAcceptCall}
              onReject={handleEndCall}
              onSendMessage={handleSendMessage}
            />
          )}

          {screen === 'active' && (
            <ActiveCallScreen
              caller={caller}
              contacts={contacts}
              participants={participants}
              callSeconds={callSeconds}
              recordSeconds={recordSeconds}
              controls={controls}
              sentMessages={sentMessages}
              onToggleControl={handleToggleControl}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
              onSendMessage={handleSendMessage}
              onEndCall={handleEndCall}
            />
          )}
        </div>
      </div>

      <OfflineIndicator />
    </div>
  );
}
