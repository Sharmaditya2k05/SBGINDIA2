/**
 * The words around one status change (D-349): the button on the page and — for the moves that are hard to take back —
 * the one question that is asked first. There is no message to write and nothing is said about telling the customer:
 * the site never does that, staff phone them.
 */
export interface ActionCopy {
  /** The button on the page. */
  button: string;
  /** Present only for a move that asks first: the question and the confirm button. */
  confirm: { title: (reference: string) => string; button: string } | null;
}

const ACTIONS: Readonly<Record<string, ActionCopy>> = {
  IN_PROGRESS: { button: 'Mark in progress', confirm: null },
  QUOTED: { button: 'Mark as quoted', confirm: null },
  ACCEPTED: { button: 'Accept', confirm: null },
  REJECTED: {
    button: 'Reject',
    confirm: { title: () => 'Reject this enquiry?', button: 'Reject enquiry' },
  },
  CANCELLED: {
    button: 'Cancel enquiry',
    confirm: { title: () => 'Cancel this enquiry?', button: 'Cancel enquiry' },
  },
  CLOSED: {
    button: 'Close enquiry',
    confirm: { title: () => 'Close this enquiry?', button: 'Close enquiry' },
  },
};

/** The copy for moving an enquiry to `to` (a plain fallback for a status this file does not know). */
export function actionCopy(to: string, statusLabel: string): ActionCopy {
  return ACTIONS[to] ?? { button: `Mark ${statusLabel.toLowerCase()}`, confirm: null };
}
