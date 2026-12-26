import { AppLink } from '@/components/ui/AppLink';
import { Placeholder } from '@/components/ui/Placeholder';
import { parseRich } from './markup';
import './rich.css';

/** Renders page copy written in the inline markup of `./markup.ts` (placeholders, bold, code, links). */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {parseRich(text).map((part, index) => {
        const key = `${part.kind}-${String(index)}`;
        switch (part.kind) {
          case 'text':
            return part.text;
          case 'token':
            return <Placeholder key={key} token={part.token} />;
          case 'strong':
            return <strong key={key}>{part.text}</strong>;
          case 'code':
            return (
              <code key={key} className="rich-code">
                {part.text}
              </code>
            );
          case 'link':
            if (part.href.startsWith('/')) {
              return (
                <AppLink key={key} to={part.href} className="rich-link">
                  {part.text}
                </AppLink>
              );
            }
            if (/^https?:\/\//i.test(part.href)) {
              return (
                <a
                  key={key}
                  href={part.href}
                  className="rich-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {part.text}
                </a>
              );
            }
            return (
              <a key={key} href={part.href} className="rich-link">
                {part.text}
              </a>
            );
        }
      })}
    </>
  );
}
