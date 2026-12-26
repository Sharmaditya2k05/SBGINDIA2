import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import type { ApiError } from '@/lib/api/client';
import { AuthPanel } from './AuthPanel';
import { linkCommonContent } from './content/links';
import { describeProblem, useProblemContext } from './problems';
import type { LinkPhase } from './use-one-shot';

export interface ResultView {
  title: string;
  body: ReactNode;
  actions: ReactNode;
}

export interface LinkResultProps {
  phase: LinkPhase;
  /** "Verifying your email address…" */
  working: string;
  done: ResultView;
  invalid: ResultView;
  /** What the API said when the request got no real answer (rate limit, offline, server trouble). */
  error: ApiError | null;
  onRetry: () => void;
}

/**
 * The result of spending an e-mailed link, in one polite live region that stays mounted while its
 * content goes from "working" to the outcome — so a screen reader hears the answer without anyone
 * having to look for it. A failure that did not spend the link offers *Try again*.
 */
export function LinkResult({ phase, working, done, invalid, error, onRetry }: LinkResultProps) {
  const common = linkCommonContent;
  const problemContext = useProblemContext();
  return (
    <div aria-live="polite" aria-atomic="true" aria-busy={phase === 'working' || undefined}>
      {phase === 'working' ? (
        <AuthPanel tone="working" title={working} />
      ) : phase === 'done' ? (
        <AuthPanel tone="success" title={done.title} actions={done.actions}>
          {done.body}
        </AuthPanel>
      ) : phase === 'invalid' ? (
        <AuthPanel tone="error" title={invalid.title} actions={invalid.actions}>
          {invalid.body}
        </AuthPanel>
      ) : (
        <AuthPanel
          tone="error"
          title={common.networkTitle}
          actions={
            <Button size="lg" onClick={onRetry}>
              {common.tryAgain}
            </Button>
          }
        >
          <p>{error ? describeProblem(error, problemContext).message : common.networkBody}</p>
        </AuthPanel>
      )}
    </div>
  );
}
