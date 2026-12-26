import type { EnquiryStatus } from '@sbg/shared/constants';
import { ENQUIRY_STATUS_LABELS, enquiryMachine } from '@sbg/shared/state';

/** One move a staff member can make from the current status. */
export interface TransitionChoice<S extends string> {
  to: S;
  /** The status as a word (`In progress`). */
  statusLabel: string;
}

/**
 * The moves `enquiryMachine` allows an ADMIN from this status — the very same table the API
 * checks, so nothing illegal is ever offered. Terminal statuses have none.
 */
export const enquiryChoices = (status: EnquiryStatus): TransitionChoice<EnquiryStatus>[] =>
  enquiryMachine.allowed(status, 'ADMIN').map((rule) => ({
    to: rule.to,
    statusLabel: ENQUIRY_STATUS_LABELS[rule.to],
  }));

export const isEnquiryTerminal = (status: EnquiryStatus): boolean =>
  enquiryMachine.isTerminal(status);

/** The usual next step from each status — the one move that gets the primary button. */
export const NEXT_ENQUIRY_STEP: Readonly<Partial<Record<EnquiryStatus, EnquiryStatus>>> = {
  NEW: 'IN_PROGRESS',
  IN_PROGRESS: 'QUOTED',
  QUOTED: 'ACCEPTED',
  ACCEPTED: 'CLOSED',
  REJECTED: 'CLOSED',
};

/** Moves that end the request on a bad note: they get a red button. */
export const isNegativeMove = (to: string): boolean => to === 'REJECTED' || to === 'CANCELLED';

/**
 * The moves that are hard to take back — reject (only "close" is left after it), cancel and close (final). They ask
 * one question with two buttons; every other move happens on the click (D-349).
 */
export const needsConfirmation = (to: string): boolean =>
  to === 'REJECTED' || to === 'CANCELLED' || to === 'CLOSED';
