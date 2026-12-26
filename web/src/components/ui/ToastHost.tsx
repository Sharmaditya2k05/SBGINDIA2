import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { Toast } from 'radix-ui';
import { useT } from '@/lib/i18n';
import { useToastStore } from '@/lib/toast';
import type { ToastTone } from '@/lib/toast';

const ICON: Record<ToastTone, typeof Info> = {
  info: Info,
  success: CircleCheck,
  error: CircleAlert,
};

const DEFAULT_MS: Record<ToastTone, number> = { info: 5000, success: 4000, error: 8000 };

/**
 * The toast viewport (Radix Toast). Errors are announced assertively, everything else politely;
 * hovering or focusing a toast pauses its timer; Esc/F8 reach the viewport; a toast with an action
 * ("Undo") gives it a keyboard shortcut hint through Radix's `altText`.
 */
export default function ToastHost() {
  const t = useT();
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <Toast.Provider swipeDirection="right" label={t('toast.region')}>
      {items.map((item) => {
        const Icon = ICON[item.tone];
        return (
          <Toast.Root
            key={item.id}
            className="toast"
            data-tone={item.tone}
            type={item.tone === 'error' ? 'foreground' : 'background'}
            duration={item.durationMs ?? DEFAULT_MS[item.tone]}
            defaultOpen
            onOpenChange={(open) => {
              if (!open) dismiss(item.id);
            }}
          >
            <Icon className="toast__icon" size={20} aria-hidden="true" />
            <div className="toast__body">
              <Toast.Title className="toast__title">{item.title}</Toast.Title>
              {item.description ? (
                <Toast.Description className="toast__description">
                  {item.description}
                </Toast.Description>
              ) : null}
            </div>
            {item.action ? (
              <Toast.Action asChild altText={item.action.label}>
                <button type="button" className="toast__action" onClick={item.action.onClick}>
                  {item.action.label}
                </button>
              </Toast.Action>
            ) : null}
            <Toast.Close className="toast__close" aria-label={t('common.close')}>
              <X size={16} aria-hidden="true" />
            </Toast.Close>
          </Toast.Root>
        );
      })}
      <Toast.Viewport className="toast-viewport" />
    </Toast.Provider>
  );
}
