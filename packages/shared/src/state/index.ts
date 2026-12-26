import type { EnquiryStatus } from '../constants/enums';
import { createStateMachine, type TransitionTable } from './machine';

export * from './machine';

export const ENQUIRY_STATUS_LABELS: Readonly<Record<EnquiryStatus, string>> = {
  NEW: 'New',
  IN_PROGRESS: 'In progress',
  QUOTED: 'Quoted',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  CLOSED: 'Closed',
};

/**
 * Enquiry lifecycle (docs/ARCHITECTURE.md §4.4).
 * Staff changes carry no reason and no message (the customer is told by phone, D-349); a customer may add a few
 * words when they withdraw.
 */
export const ENQUIRY_TRANSITIONS: TransitionTable<EnquiryStatus> = {
  NEW: [
    { to: 'IN_PROGRESS', actors: ['ADMIN'], reason: 'none' },
    { to: 'ACCEPTED', actors: ['ADMIN'], reason: 'none' },
    { to: 'REJECTED', actors: ['ADMIN'], reason: 'none' },
    { to: 'CANCELLED', actors: ['CUSTOMER', 'SYSTEM'], reason: 'optional' },
    { to: 'CANCELLED', actors: ['ADMIN'], reason: 'none' },
    { to: 'CLOSED', actors: ['ADMIN'], reason: 'none' },
  ],
  IN_PROGRESS: [
    { to: 'QUOTED', actors: ['ADMIN'], reason: 'none' },
    { to: 'ACCEPTED', actors: ['ADMIN'], reason: 'none' },
    { to: 'REJECTED', actors: ['ADMIN'], reason: 'none' },
    { to: 'CANCELLED', actors: ['CUSTOMER', 'SYSTEM'], reason: 'optional' },
    { to: 'CANCELLED', actors: ['ADMIN'], reason: 'none' },
    { to: 'CLOSED', actors: ['ADMIN'], reason: 'none' },
  ],
  QUOTED: [
    { to: 'IN_PROGRESS', actors: ['ADMIN'], reason: 'none' },
    { to: 'ACCEPTED', actors: ['ADMIN'], reason: 'none' },
    { to: 'REJECTED', actors: ['ADMIN'], reason: 'none' },
    { to: 'CANCELLED', actors: ['CUSTOMER', 'SYSTEM'], reason: 'optional' },
    { to: 'CANCELLED', actors: ['ADMIN'], reason: 'none' },
    { to: 'CLOSED', actors: ['ADMIN'], reason: 'none' },
  ],
  ACCEPTED: [
    { to: 'CLOSED', actors: ['ADMIN'], reason: 'none' },
    { to: 'CANCELLED', actors: ['CUSTOMER', 'SYSTEM'], reason: 'optional' },
    { to: 'CANCELLED', actors: ['ADMIN'], reason: 'none' },
  ],
  REJECTED: [{ to: 'CLOSED', actors: ['ADMIN'], reason: 'none' }],
  CANCELLED: [],
  CLOSED: [],
};

export const enquiryMachine = createStateMachine(
  ENQUIRY_TRANSITIONS,
  ENQUIRY_STATUS_LABELS,
  'enquiry',
);

/** Statuses from which a customer can still withdraw / cancel. */
export const enquiryCancellableByCustomer = (status: EnquiryStatus): boolean =>
  enquiryMachine.allowed(status, 'CUSTOMER').some((rule) => rule.to === 'CANCELLED');

/** "Open" = still in play (used by account deletion to auto-cancel). */
export const isEnquiryOpen = (status: EnquiryStatus): boolean => !enquiryMachine.isTerminal(status);
