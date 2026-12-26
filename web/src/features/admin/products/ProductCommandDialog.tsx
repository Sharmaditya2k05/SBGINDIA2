import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { CommandTarget, ConfirmedCommand, ProductCommands } from './use-product-commands';
import { quoted } from './product-labels';

interface Copy {
  title: string;
  description: string;
  confirm: string;
  tone: 'default' | 'danger';
}

const COPY: Record<ConfirmedCommand, (target: CommandTarget) => Copy> = {
  publish: ({ name }) => ({
    title: `Publish ${quoted(name)}?`,
    description: 'Customers will see this stone on the website straight away.',
    confirm: 'Publish',
    tone: 'default',
  }),
  unpublish: ({ name }) => ({
    title: `Unpublish ${quoted(name)}?`,
    description:
      'Customers will no longer see this stone on the website. It goes back to being a draft, and you can publish it again later.',
    confirm: 'Unpublish',
    tone: 'default',
  }),
  archive: ({ name }) => ({
    title: `Archive ${quoted(name)}?`,
    description:
      'Customers will no longer see this stone, and it is hidden from your normal list. You can bring it back later as a draft.',
    confirm: 'Archive',
    tone: 'default',
  }),
  delete: ({ name }) => ({
    title: `Move ${quoted(name)} to the trash?`,
    description:
      'Customers will no longer see this stone. You can undo this for the next few minutes, and bring it back from the trash at any time.',
    confirm: 'Move to trash',
    tone: 'danger',
  }),
};

/** The "are you sure?" for the lifecycle commands that change what customers see. */
export function ProductCommandDialog({ commands }: { commands: ProductCommands }) {
  const { pending, cancel, confirm } = commands;
  const copy = pending ? COPY[pending.command](pending.target) : null;
  return (
    <ConfirmDialog
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
      title={copy?.title ?? ''}
      description={copy?.description}
      confirmLabel={copy?.confirm ?? ''}
      tone={copy?.tone ?? 'default'}
      onConfirm={confirm}
    />
  );
}
