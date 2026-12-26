import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Plus, X } from 'lucide-react';
import { SPEC_ROWS, specOf, stone, stones, type Stone } from '../data';
import { useCompare } from '../store';
import { Scene, type Room, type Slot } from '../components/Scene';
import { Dots, PageHero, SplitView, UseIcon } from '../components/ui';

const VIEWS: { id: string; label: string; room: Room; slot: Slot }[] = [
  { id: 'kitchen', label: 'Kitchen', room: 'kitchen', slot: 'counter' },
  { id: 'floor', label: 'Floor', room: 'living', slot: 'floor' },
  { id: 'stairs', label: 'Stairs', room: 'staircase', slot: 'counter' },
  { id: 'wall', label: 'Wall', room: 'living', slot: 'wall' },
];
const DEFAULTS = ['imperial-red-granite-slab', 'steel-grey-granite-tiles'];

function Picker({ value, onChange, exclude, label }: { value: string; onChange: (slug: string) => void; exclude: string[]; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cur = stone(value);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className={`pick ${open ? 'is-open' : ''}`} ref={box}>
      <button type="button" className="pick__btn" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}>
        {cur ? <img src={cur.macro.src} alt="" /> : <i />}
        <span>{cur ? cur.name : 'Choose a stone'}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <ul className="pick__menu" role="listbox" aria-label={label}>
          {stones.filter((s) => s.slug === value || !exclude.includes(s.slug)).map((s) => (
            <li key={s.slug} role="option" aria-selected={s.slug === value}>
              <button type="button" className={s.slug === value ? 'is-on' : ''} onClick={() => { onChange(s.slug); setOpen(false); }}>
                <img src={s.macro.src} alt="" loading="lazy" />
                <span>{s.name}<small>{s.color.label}</small></span>
                {s.slug === value && <Check size={15} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Compare() {
  const { list, replace, remove } = useCompare();
  const [view, setView] = useState(VIEWS[2]);
  const slugs = list.length >= 2 ? list : [...list, ...DEFAULTS.filter((d) => !list.includes(d))].slice(0, 2);
  const cols = slugs.map(stone).filter((s): s is Stone => Boolean(s));
  const [a, b] = cols;
  const setAt = (i: number, slug: string) => {
    if (list.length < 2) slugs.forEach((s, k) => replace(k, k === i ? slug : s));
    else replace(i, slug);
  };
  const best = (key: string) => Math.max(...cols.map((s) => specOf(s, key)?.score ?? 0));
  const priceAll = `/contact?stone=${cols.map((s) => s.slug).join(',')}`;

  return (
    <>
      <PageHero title="Compare stones side by side." sub="See the real difference in look and performance, then pick the right stone for your space." />
      <section className="wrap sec sec--tight">
        <div className="chips chips--center" role="group" aria-label="Room">
          {VIEWS.map((v) => <button key={v.id} type="button" className={`chip chip--lg ${view.id === v.id ? 'is-on' : ''}`} aria-pressed={view.id === v.id} onClick={() => setView(v)}>{v.label}</button>)}
        </div>
        <div className="cmp__view">
          <SplitView
            hint
            leftLabel={a.name}
            rightLabel={b.name}
            left={<Scene room={view.room} picks={{ [view.slot]: a }} title={`${view.label} with ${a.name}`} />}
            right={<Scene room={view.room} picks={{ [view.slot]: b }} title={`${view.label} with ${b.name}`} />}
          />
        </div>

        <div className="cmp card">
          <div className="cmp__scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col"><span className="sr">Feature</span></th>
                  {cols.map((s, i) => (
                    <th scope="col" key={s.slug}>
                      <img src={s.macro.src} alt="" />
                      <Link to={`/stones/${s.slug}`}>{s.name}</Link>
                      <div className="cmp__ctl">
                        <Picker label={`Change stone ${i + 1}`} value={s.slug} exclude={slugs} onChange={(v) => setAt(i, v)} />
                        {cols.length > 2 && <button type="button" className="icon-btn" onClick={() => remove(s.slug)} aria-label={`Remove ${s.name}`}><X size={14} /></button>}
                      </div>
                    </th>
                  ))}
                  {cols.length < 3 && (
                    <th scope="col" className="cmp__add">
                      <Plus size={22} aria-hidden="true" />
                      <b>Add a stone</b>
                      <Picker label="Add a third stone" value="" exclude={slugs} onChange={(v) => { slugs.forEach((s, k) => replace(k, s)); replace(2, v); }} />
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">Colour</th>{cols.map((s) => <td key={s.slug}><i className="dot" style={{ background: s.color.hex }} /> {s.color.label}</td>)}{cols.length < 3 && <td />}</tr>
                <tr><th scope="row">Type</th>{cols.map((s) => <td key={s.slug}>{s.category.name}</td>)}{cols.length < 3 && <td />}</tr>
                <tr><th scope="row">Finishes</th>{cols.map((s) => <td key={s.slug}>{s.finishes.join(', ')}</td>)}{cols.length < 3 && <td />}</tr>
                <tr><th scope="row">Thickness</th>{cols.map((s) => <td key={s.slug}>{s.thickness.join(', ')} mm</td>)}{cols.length < 3 && <td />}</tr>
                {SPEC_ROWS.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{r.label}<small>{r.note}</small></th>
                    {cols.map((s) => {
                      const v = specOf(s, r.key);
                      return <td key={s.slug} className={v && v.score === best(r.key) && r.key !== 'density' ? 'is-best' : ''}>{v ? <><Dots n={v.score} /><small>{v.text}</small></> : '—'}</td>;
                    })}
                    {cols.length < 3 && <td />}
                  </tr>
                ))}
                <tr><th scope="row">Outdoor use</th>{cols.map((s) => <td key={s.slug}>{s.uses.some((u) => u.slug === 'landscaping') ? <><Check size={16} className="ok" /> Yes</> : 'Ask us'}</td>)}{cols.length < 3 && <td />}</tr>
                <tr><th scope="row">Best for</th>{cols.map((s) => <td key={s.slug}><div className="minichips">{s.uses.map((u) => <span key={u.slug}><UseIcon slug={u.slug} size={13} /> {u.label}</span>)}</div></td>)}{cols.length < 3 && <td />}</tr>
                <tr className="cmp__btns"><th scope="row"><span className="sr">Actions</span></th>{cols.map((s) => <td key={s.slug}><Link className="btn btn--red btn--sm" to={`/contact?stone=${s.slug}`}>Get price <ArrowRight size={14} /></Link></td>)}{cols.length < 3 && <td />}</tr>
              </tbody>
            </table>
          </div>
        </div>
        <p className="mute sm center">Lab values are indicative. Dots score each stone against the range we stock.</p>
        <div className="row row--center"><Link className="btn btn--red btn--wide" to={priceAll}>Get price for {cols.length === 2 ? 'both' : 'all three'} <ArrowRight size={18} /></Link></div>
      </section>
    </>
  );
}
