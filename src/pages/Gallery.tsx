import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { USES, colors, stones, type Stone } from '../data';
import { PageHero } from '../components/ui';

type Item = { src: string; alt: string; tag: string; caption: string; stone?: Stone; video?: string };

const ITEMS: Item[] = [
  ...stones.flatMap((s) => s.gallery.filter((g) => g.kind !== 'MACRO').map((g) => ({ src: g.src, alt: g.alt, tag: s.color.slug, caption: g.alt, stone: s }))),
  ...USES.map((u) => ({ src: u.img, alt: `${u.name} in granite, preview image`, tag: 'rooms', caption: `${u.name} preview: ${u.line}` })),
  { src: '/img/factory-poster.webp', alt: 'Granite blocks at the quarry', tag: 'factory', caption: 'From block to slab', video: '/img/factory.mp4' },
];
const FILTERS = [{ slug: '', label: 'All' }, ...colors.map((c) => ({ slug: c.slug, label: c.label })), { slug: 'rooms', label: 'Rooms' }, { slug: 'factory', label: 'Factory' }];

export default function Gallery() {
  const [tag, setTag] = useState('');
  const [open, setOpen] = useState(-1);
  const list = useMemo(() => {
    const out = ITEMS.filter((i) => !tag || i.tag === tag);
    // interleave so the wall is not grouped stone by stone
    return tag ? out : out.map((v, i) => ({ v, k: (i * 7) % out.length })).sort((a, b) => a.k - b.k).map((x) => x.v);
  }, [tag]);
  const cur = open >= 0 ? list[open] : null;

  useEffect(() => {
    if (open < 0) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % list.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + list.length) % list.length);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', key);
    };
  }, [open, list.length]);

  return (
    <>
      <PageHero title="Real stone, up close." sub="Slabs from our yard, rooms in granite and a look inside the factory." img="/img/hero-gallery.webp" />
      <section className="wrap sec sec--tight">
        <div className="chips" role="group" aria-label="Filter the gallery">
          {FILTERS.map((f) => <button key={f.slug} type="button" className={`chip chip--lg ${tag === f.slug ? 'is-on' : ''}`} aria-pressed={tag === f.slug} onClick={() => setTag(f.slug)}>{f.label}</button>)}
        </div>
        <div className="masonry">
          {list.map((it, i) => (
            <button key={it.src} type="button" className="tile" onClick={() => setOpen(i)} aria-label={`Open: ${it.alt}`}>
              <img src={it.src} alt={it.alt} loading="lazy" />
              {it.video && <span className="tile__play"><Play size={22} /></span>}
              <span className="tag">{it.stone ? it.stone.name : it.tag === 'factory' ? 'Factory' : it.alt.replace(' in granite', '')}</span>
            </button>
          ))}
        </div>
      </section>

      {cur && (
        <div className="lbox" role="dialog" aria-modal="true" aria-label={cur.alt}>
          <div className="lbox__top"><span>{open + 1} / {list.length}</span><button type="button" className="icon-btn" onClick={() => setOpen(-1)} aria-label="Close"><X size={22} /></button></div>
          <div className="lbox__stage" key={cur.src}>
            {cur.video ? <video src={cur.video} poster={cur.src} controls autoPlay muted playsInline /> : <img src={cur.src} alt={cur.alt} />}
            <button type="button" className="lbox__nav lbox__prev" onClick={() => setOpen((open - 1 + list.length) % list.length)} aria-label="Previous"><ChevronLeft size={22} /></button>
            <button type="button" className="lbox__nav lbox__next" onClick={() => setOpen((open + 1) % list.length)} aria-label="Next"><ChevronRight size={22} /></button>
          </div>
          <div className="lbox__info">
            <p>{cur.caption}</p>
            {cur.stone && (
              <div className="lbox__stone">
                <img src={cur.stone.macro.src} alt="" />
                <span><small>Stone</small><b>{cur.stone.name}</b></span>
                <Link className="btn btn--glass btn--sm" to={`/stones/${cur.stone.slug}`}>View stone <ArrowRight size={14} /></Link>
                <Link className="btn btn--red btn--sm" to={`/visualizer?stone=${cur.stone.slug}`}>Try in visualizer <ArrowRight size={14} /></Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
