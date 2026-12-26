import { useState } from 'react';
import { Send, X } from 'lucide-react';
import { QUICK_REPLIES } from '../data/contacts';
import { CallControls, Contact } from '../types/call';
import {
  AnswerCallGlyph,
  CallerAvatarIcon,
  EndCallGlyph,
  LoudGlyph,
  MessageGlyph,
  VoiceRecordGlyph,
} from './Icons';

interface CallingScreenProps {
  caller: Contact;
  controls: CallControls;
  callDirection?: 'incoming' | 'outgoing';
  onToggleControl: (key: keyof CallControls) => void;
  onAccept: () => void;
  onReject: () => void;
  onSendMessage: (text: string) => void;
}

export function CallingScreen({
  caller,
  controls,
  callDirection = 'incoming',
  onToggleControl,
  onAccept,
  onReject,
  onSendMessage,
}: CallingScreenProps) {
  const [messageOpen, setMessageOpen] = useState(false);

  return (
    <div className="screen-calling-bg animate-screen-in relative flex h-full w-full flex-col justify-between overflow-hidden px-7 pb-10 pt-20 text-white select-none">
      {/* Caller Identity & Halo */}
      <header className="relative z-10 flex flex-col items-center text-center">
        <div className="relative mb-6 flex h-[116px] w-[116px] items-center justify-center">
          <span
            className="animate-avatar-halo pointer-events-none absolute inset-0 rounded-full border border-white/25 bg-white/[0.04]"
            aria-hidden="true"
          />
          <div className="flex h-[84px] w-[84px] items-center justify-center rounded-full border border-white/20 bg-white/[0.08] backdrop-blur-sm">
            <CallerAvatarIcon className="h-11 w-11 text-white" />
          </div>
        </div>

        <h1 className="max-w-full truncate text-[24px] font-semibold tracking-[-0.01em] text-white">
          {caller.name}
        </h1>
        <p className="mt-2 text-[12px] font-medium tracking-[0.16em] text-white/75 uppercase">
          {callDirection === 'outgoing' ? 'Dialing' : 'Calling'}
        </p>
      </header>

      {/* Lower Quick Actions + Dual Reject / Accept Buttons */}
      <div className="relative z-10 space-y-10 pt-8">
        <div className="mx-auto grid w-full max-w-[276px] grid-cols-3 items-center justify-items-center">
          <button
            type="button"
            onClick={() => onToggleControl('loud')}
            aria-pressed={controls.loud}
            className="flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-150 ${
                controls.loud
                  ? 'border-white bg-white text-[#2f239d]'
                  : 'border-white/35 bg-white/[0.08] text-white hover:bg-white/[0.16]'
              }`}
            >
              <LoudGlyph className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium text-white/85">Loud</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleControl('recording')}
            aria-pressed={controls.recording}
            className="flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-150 ${
                controls.recording
                  ? 'border-[#ff9c94] bg-[#ef4336] text-white'
                  : 'border-white/35 bg-white/[0.08] text-white hover:bg-white/[0.16]'
              }`}
            >
              <VoiceRecordGlyph className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium text-white/85">Record</span>
          </button>

          <button
            type="button"
            onClick={() => setMessageOpen(true)}
            className="flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/35 bg-white/[0.08] text-white transition-all duration-150 hover:bg-white/[0.16]">
              <MessageGlyph className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium text-white/85">Message</span>
          </button>
        </div>

        <footer
          className={`mx-auto flex w-full max-w-[260px] items-center ${
            callDirection === 'outgoing' ? 'justify-center' : 'justify-between'
          }`}
        >
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={onReject}
              aria-label={callDirection === 'outgoing' ? 'End call' : 'Reject call'}
              className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#ef4336] text-white shadow-[0_12px_28px_rgba(239,67,54,0.42)] transition-all duration-150 hover:bg-[#f64e41] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <EndCallGlyph className="h-7 w-7" />
            </button>
            <span className="mt-2.5 text-[11px] font-medium text-white/75">
              {callDirection === 'outgoing' ? 'End Call' : 'Reject'}
            </span>
          </div>

          {callDirection === 'incoming' && (
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={onAccept}
                aria-label="Accept call"
                className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#38d367] text-white shadow-[0_12px_28px_rgba(56,211,103,0.42)] transition-all duration-150 hover:bg-[#44de72] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <AnswerCallGlyph className="h-7 w-7" />
              </button>
              <span className="mt-2.5 text-[11px] font-medium text-white/75">Accept</span>
            </div>
          )}
        </footer>
      </div>

      {/* Quick Reply Sheet */}
      {messageOpen && (
        <div
          className="absolute inset-0 z-30 flex items-end bg-[#050618]/60 backdrop-blur-[2px]"
          onClick={() => setMessageOpen(false)}
        >
          <div
            className="animate-sheet-up w-full rounded-t-[26px] border-t border-white/15 bg-[#121646]/95 px-5 pb-6 pt-3 shadow-[0_-18px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-[15px] font-semibold">Reply with message</h2>
              <button
                type="button"
                onClick={() => setMessageOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {QUICK_REPLIES.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  onClick={() => {
                    onSendMessage(reply);
                    setMessageOpen(false);
                    onReject();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl bg-white/[0.08] px-3.5 py-2.5 text-left text-[13px] font-medium text-white/90 hover:bg-white/[0.15]"
                >
                  <span>{reply}</span>
                  <Send className="h-3.5 w-3.5 text-white/60" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
