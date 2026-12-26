interface IconProps {
  className?: string;
}

/** Minimalist rounded user glyph matching the phone UI reference */
export function CallerAvatarIcon({ className = 'w-9 h-9' }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="10.2" r="4.4" />
      <path d="M8.4 24.4c0-3.1 2.2-5.4 5.2-5.4h4.8c3 0 5.2 2.3 5.2 5.4v.4a1.6 1.6 0 0 1-1.6 1.6H10a1.6 1.6 0 0 1-1.6-1.6v-.4Z" />
    </svg>
  );
}

/** Rounded square with center dot, matching the Record icon in the reference */
export function RecordGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="3.2" />
      <circle cx="12" cy="12" r="2.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Circle containing two vertical pause bars */
export function PauseGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.6" />
      <line x1="9.8" y1="8.9" x2="9.8" y2="15.1" />
      <line x1="14.2" y1="8.9" x2="14.2" y2="15.1" />
    </svg>
  );
}

/** Crisp thin plus sign */
export function AddGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="12" y1="4.8" x2="12" y2="19.2" />
      <line x1="4.8" y1="12" x2="19.2" y2="12" />
    </svg>
  );
}

/** Minimalist person icon for Contact button */
export function ContactGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="7.6" r="3.1" />
      <path d="M6.4 18.2c0-2.5 1.8-4.2 4.2-4.2h2.8c2.4 0 4.2 1.7 4.2 4.2v.4a1.2 1.2 0 0 1-1.2 1.2H7.6a1.2 1.2 0 0 1-1.2-1.2v-.4Z" />
    </svg>
  );
}

/** Speech bubble with horizontal lines matching the reference Message icon */
export function MessageGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5.2 5.4h13.6a1.8 1.8 0 0 1 1.8 1.8v8a1.8 1.8 0 0 1-1.8 1.8h-8.5l-4.1 3.2c-.5.4-1.2 0-1.2-.6v-2.6a1.6 1.6 0 0 1-1.6-1.6V7.2a1.8 1.8 0 0 1 1.8-1.8Z" />
      <line x1="8" y1="9.6" x2="16" y2="9.6" />
      <line x1="8" y1="12.9" x2="13.5" y2="12.9" />
    </svg>
  );
}

/** Crossed-out microphone for Mute as requested */
export function MuteMicGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9.5 6.8a2.5 2.5 0 0 1 5 0v4.1" />
      <path d="M14.5 13.7a2.5 2.5 0 0 1-4.8-.9V9.8" />
      <path d="M6.4 11.4a5.6 5.6 0 0 0 9.6 4" />
      <path d="M17.6 11.4c0 1-.2 1.9-.6 2.7" />
      <line x1="12" y1="17.1" x2="12" y2="20" />
      <line x1="9.2" y1="20" x2="14.8" y2="20" />
      <line x1="4.8" y1="4.8" x2="19.2" y2="19.2" />
    </svg>
  );
}

/** Crisp megaphone/speaker outline icon matching Loud in the reference */
export function LoudGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5.5 9.8h2.6l4.6-3.7c.6-.5 1.5-.1 1.5.7v10.4c0 .8-.9 1.2-1.5.7l-4.6-3.7H5.5a1.5 1.5 0 0 1-1.5-1.5v-1.4a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="M17 9.4a3.6 3.6 0 0 1 0 5.2" />
      <path d="M19.4 7a6.9 6.9 0 0 1 0 10" />
    </svg>
  );
}

/** 3x3 square-dot keypad grid icon matching Menu in the reference */
export function KeypadGridGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <rect x="4.8" y="4.8" width="3.1" height="3.1" rx="0.6" />
      <rect x="10.45" y="4.8" width="3.1" height="3.1" rx="0.6" />
      <rect x="16.1" y="4.8" width="3.1" height="3.1" rx="0.6" />
      <rect x="4.8" y="10.45" width="3.1" height="3.1" rx="0.6" />
      <rect x="10.45" y="10.45" width="3.1" height="3.1" rx="0.6" />
      <rect x="16.1" y="10.45" width="3.1" height="3.1" rx="0.6" />
      <rect x="4.8" y="16.1" width="3.1" height="3.1" rx="0.6" />
      <rect x="10.45" y="16.1" width="3.1" height="3.1" rx="0.6" />
      <rect x="16.1" y="16.1" width="3.1" height="3.1" rx="0.6" />
    </svg>
  );
}

/** Solid downward phone handset for Reject / End Call */
export function EndCallGlyph({ className = 'w-7 h-7' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 8.2c-3.8 0-7.2 1.1-9.6 3.1-.6.5-.7 1.3-.3 2l1.6 2.5c.4.6 1.2.8 1.8.5l2.7-1.2c.6-.3.9-.9.8-1.5l-.2-1.5c1-.3 2.1-.4 3.2-.4s2.2.1 3.2.4l-.2 1.5c-.1.6.2 1.2.8 1.5l2.7 1.2c.6.3 1.4.1 1.8-.5l1.6-2.5c.4-.7.3-1.5-.3-2-2.4-2-5.8-3.1-9.6-3.1Z" />
    </svg>
  );
}

/** Solid angled phone handset for Answer / Call */
export function AnswerCallGlyph({ className = 'w-7 h-7' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.6 10.8a15.3 15.3 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" />
    </svg>
  );
}

/** Minimalist circular history clock glyph */
export function HistoryGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.2" />
      <polyline points="12 7.8 12 12 15 13.8" />
    </svg>
  );
}

/** Audio cassette / voicemail-style record glyph for Screen 2 */
export function VoiceRecordGlyph({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="6.5" width="18" height="11" rx="2.6" />
      <circle cx="8.5" cy="12" r="2.1" />
      <circle cx="15.5" cy="12" r="2.1" />
      <line x1="8.5" y1="14.1" x2="15.5" y2="14.1" />
    </svg>
  );
}
