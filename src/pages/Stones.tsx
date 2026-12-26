import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { USES, categories, colors, stones } from '../data';
import { PageHero, StoneCard } from '../components/ui';

export default function Stones() {
  const [sp, setSp] = useSearchParams();
  const [sheet, setSheet] = useState(false);
  const color = sp.get('color') || '';
  const type = sp.get('type') || '';
  const use = sp.get('use') || '';
  const q = sp.get('q') || '';
  const sort = sp.get('sort') || 'picks';
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(sp);
    if (v) next.set(k, v);
    else next.delete(k);
    setSp(next, { replace: true });
  };
  const active = [color, type, use, q].filter(Boolean).length;

  const list = useMemo(() => {
    const out = stones.filter(
      (s) =>
        (!color || s.color.slug === color) &&
        (!type || s.category.slug === type) &&
        (!use || s.uses.some((u) => u.slug === use)) &&
        (!q || s.name.toLowerCase().includes(q.toLowerCase().trim())),
    );
    if (sort === 'az') out.sort((a, b) => a.name.localeCompare(b.name));
    else out.sort((a, b) => Number(b.featured) - Number(a.featured));
    return out;
  }, [color, type, use, q, sort]);

  return (
    <>
      <PageHero title="Find your stone" sub="Natural granite for kitchens, floors, stairs, walls and outdoor spaces." img="/img/hero-gallery.webp" />
      <div className="fbar">
        <div className="wrap fbar__in">
          <button type="button" className="btn btn--red btn--sm fbar__toggle" onClick={() => setSheet(true)}>
            <SlidersHorizontal size={16} /> Filter{active ? ` (${active})` : ''}
          </button>
          <div className={`fbar__filters ${sheet ? 'is-open' : ''}`}>
            <div className="fbar__sheet-head"><b>Filter stones</b><button type="button" className="icon-btn" onClick={() => setSheet(false)} aria-label="Close filters"><X size={18} /></button></div>
            <div className="chips" role="group" aria-label="Colour">
              {colors.map((c) => (
                <button key={c.slug} type="button" className={`chip ${color === c.slug ? 'is-on' : ''}`} aria-pressed={color === c.slug} onClick={() => set('color', color === c.slug ? '' : c.slug)}>
                  <i style={{ background: c.hex }} /> {c.label}
                </button>
              ))}
            </div>
            <select aria-label="Type" value={type} onChange={(e) => set('type', e.target.value)}>
              <option value="">All types</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
            <select aria-label="Best for" value={use} onChange={(e) => set('use', e.target.value)}>
              <option value="">Best for: any space</option>
              {USES.map((u) => <option key={u.slug} value={u.slug}>{u.name}</option>)}
            </select>
            <button type="button" className="btn btn--red fbar__apply" onClick={() => setSheet(false)}>Show {list.length} {list.length === 1 ? 'stone' : 'stones'}</button>
          </div>
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <input type="search" placeholder="Search stone name" value={q} onChange={(e) => set('q', e.target.value)} aria-label="Search stone name" />
          </label>
          <select aria-label="Sort" value={sort} onChange={(e) => set('sort', e.target.value === 'picks' ? '' : e.target.value)}>
            <option value="picks">Sort: Our picks</option>
            <option value="az">Sort: A to Z</option>
          </select>
        </div>
      </div>
      {sheet && <div className="scrim" onClick={() => setSheet(false)} />}

      <section className="wrap sec sec--tight">
        <p className="count" aria-live="polite">
          {list.length} {list.length === 1 ? 'stone' : 'stones'}
          {active > 0 && <button type="button" className="tlink" onClick={() => setSp({}, { replace: true })}>Clear filters</button>}
        </p>
        {list.length ? (
          <div className="grid g4">{list.map((s) => <StoneCard key={s.slug} s={s} />)}</div>
        ) : (
          <div className="empty card"><h2>No stones match those filters.</h2><p className="mute">Try removing a filter, or ask us. We can often source a stone that is not listed.</p></div>
        )}
      </section>
    </>
  );
}
