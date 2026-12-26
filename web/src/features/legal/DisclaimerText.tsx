import { clsx } from 'clsx';
import { DISCLAIMER } from './disclaimer';

/**
 * The Legal Disclaimer, line by line as the owner wrote it (`disclaimer.ts`). Its title is the page's `h1`, the numbered
 * clauses are `h2`.
 */
export function DisclaimerText({ className }: { className?: string }) {
  const Title = 'h1';
  const Heading = 'h2';
  return (
    <div className={clsx('disclaimer', className)}>
      {DISCLAIMER.map((line, index) => {
        const key = `${String(index)}-${line.kind}`;
        switch (line.kind) {
          case 'title':
            return (
              <Title key={key} className="disclaimer__title">
                {line.text}
              </Title>
            );
          case 'firm':
            return (
              <p key={key} className="disclaimer__firm">
                {line.text}
              </p>
            );
          case 'effective':
            return (
              <p key={key} className="disclaimer__effective">
                {line.text}
              </p>
            );
          case 'heading':
            return (
              <Heading key={key} className="disclaimer__heading">
                {line.text}
              </Heading>
            );
          case 'contact':
            return (
              <p key={key} className="disclaimer__contact">
                {line.text}
              </p>
            );
          case 'text':
            return (
              <p key={key} className="disclaimer__text">
                {line.text}
              </p>
            );
        }
      })}
    </div>
  );
}
