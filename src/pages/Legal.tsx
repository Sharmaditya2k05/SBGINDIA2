import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { legal } from '../data';

const id = (t: string) => 's-' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Legal() {
  const heads = legal.filter(([tag]) => tag === 'h2').map(([, t]) => t);
  const intro = legal.slice(1, legal.findIndex(([tag]) => tag === 'h2'));
  const body = legal.slice(legal.findIndex(([tag]) => tag === 'h2'));
  return (
    <>
      <div className="wrap crumbs"><Link to="/">Home</Link><ChevronRight size={14} /><span>Legal disclaimer</span></div>
      <section className="wrap legal">
        <aside className="card pad legal__toc">
          <b>Contents</b>
          <ol>{heads.map((h) => <li key={h}><a href={`#${id(h)}`}>{h.replace(/^\d+\.\s*/, '')}</a></li>)}</ol>
        </aside>
        <article>
          <h1>Legal Disclaimer</h1>
          {intro.map(([, t], i) => <p key={i} className="mute">{t}</p>)}
          {body.map(([tag, t], i) =>
            tag === 'h2' ? <h2 key={i} id={id(t)}>{t}</h2> : tag === 'h3' ? <h3 key={i}>{t}</h3> : tag === 'li' ? <p key={i} className="legal__li">{t}</p> : <p key={i}>{t}</p>,
          )}
        </article>
      </section>
    </>
  );
}
