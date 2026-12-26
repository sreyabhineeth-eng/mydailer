import { CallRecord, Contact } from '../types/call';

export const PRIMARY_CALLER: Contact = {
  id: 'john-doe',
  name: 'John Doe',
  phone: '+1 (415) 555-0194',
  role: 'Product Design Lead',
  location: 'San Francisco, CA',
  email: 'john.doe@example.com',
};

export const CONTACTS_LIST: Contact[] = [
  PRIMARY_CALLER,
  {
    id: 'sarah-chen',
    name: 'Sarah Chen',
    phone: '+1 (415) 555-0148',
    role: 'Engineering Manager',
    location: 'Seattle, WA',
    email: 'sarah.chen@example.com',
  },
  {
    id: 'david-morales',
    name: 'David Morales',
    phone: '+1 (646) 555-0172',
    role: 'Operations Director',
    location: 'New York, NY',
    email: 'd.morales@example.com',
  },
  {
    id: 'elena-rostova',
    name: 'Elena Rostova',
    phone: '+1 (312) 555-0126',
    role: 'Senior Researcher',
    location: 'Chicago, IL',
    email: 'elena.r@example.com',
  },
  {
    id: 'marcus-vance',
    name: 'Marcus Vance',
    phone: '+1 (512) 555-0183',
    role: 'Account Executive',
    location: 'Austin, TX',
    email: 'm.vance@example.com',
  },
];

export const INITIAL_CALL_HISTORY: CallRecord[] = [
  {
    id: 'hist-1',
    name: 'Sarah Chen',
    phone: '+1 (415) 555-0148',
    direction: 'incoming',
    durationSec: 264,
    timestamp: 'Today, 11:42 AM',
  },
  {
    id: 'hist-2',
    name: 'John Doe',
    phone: '+1 (415) 555-0194',
    direction: 'outgoing',
    durationSec: 89,
    timestamp: 'Today, 09:15 AM',
  },
  {
    id: 'hist-3',
    name: 'David Morales',
    phone: '+1 (646) 555-0172',
    direction: 'missed',
    durationSec: 0,
    timestamp: 'Yesterday, 6:08 PM',
  },
  {
    id: 'hist-4',
    name: 'Elena Rostova',
    phone: '+1 (312) 555-0126',
    direction: 'outgoing',
    durationSec: 512,
    timestamp: 'Yesterday, 2:30 PM',
  },
];

export const QUICK_REPLIES: string[] = [
  "I'll call you back shortly.",
  'On my way right now.',
  'Can I call you in 10 minutes?',
  'Please send the details here.',
];

export const KEYPAD_KEYS: Array<{ digit: string; letters: string }> = [
  { digit: '1', letters: '' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
  { digit: '*', letters: '' },
  { digit: '0', letters: '+' },
  { digit: '#', letters: '' },
];
