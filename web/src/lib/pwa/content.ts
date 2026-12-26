/** The words of the two notices the installable site can show (both are toasts; see `service-worker.ts`). */
export interface PwaCopy {
  update: {
    title: string;
    description: string;
    action: string;
  };
  install: {
    title: string;
    description: string;
    action: string;
  };
}

export const content = {
  update: {
    title: 'A new version is ready',
    description: 'Refresh to load it. Nothing you are typing is lost until you do.',
    action: 'Refresh',
  },
  install: {
    title: 'Add Shree Balaji Granites to your device',
    description: 'Open the collection straight from your home screen, even on a weak connection.',
    action: 'Install',
  },
} satisfies PwaCopy;
