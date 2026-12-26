import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, ChevronRight, Columns2, Home as HomeIcon, Image as ImageIcon, Search, Sofa } from 'lucide-react';
import { SPEC_ROWS, pairsFor, specOf, stone, stones, wa } from '../data';
import { useCompare } from '../store';
import { Scene } from '../components/Scene';
import { CtaBand, Dots, Reveal, SectionHead, StoneCard, UseIcon, WhatsAppIcon } from '../components/ui';

const USE_ROOM: Record<string, string> = { kitchen: '/img/use-kitchen.webp', flooring: '/img/use-flooring.webp', staircases: '/img/use-staircases.webp', cladding: '/img/use-cladding.webp', landscaping: '/img/use-landscaping.webp' };

export default function StonePage() {
  const { slug } = useParams();
  const s = stone(slug);
  const { has, toggle, full } = useCompare();
  const [tab, setTab] = useState<'stone' | 'room' | 'close'>('stone');
  const [idx, setIdx] = useState(0);
  const [finish, setFinish] = useState('');
  const [thick, setThick] = useState(0);
  useEffect(() => {
    setTab('stone');
    setIdx(0);
    setFinish(s?.finishes[0] ?? '');
    setThick(s?.thickness[0] ?? 0);
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s) {
    return (
      <section className="wrap sec center">
        <h1>We could not find that stone.</h1>
        <Link className="btn btn--red" to="/stones">See all stones</Link>
      </section>
    );
  }
  const photos = s.gallery.filter((g) => g.kind !== 'MACRO');
  const kitchen = s.uses.some((u) => u.slug === 'kitchen');
  const priceLink = `/contact?stone=${s.slug}&finish=${encodeURIComponent(finish)}&thick=${thick}`;
  const similar = stones.filter((x) => x.slug !== s.slug && (x.color.slug === s.color.slug || x.category.slug === s.category.slug)).slice(0, 4);

  return (
    <>
      <div className="wrap crumbs">
        <Link to="/">Home</Link><ChevronRight size={14} /><Link to="/stones">Stones</Link><ChevronRight size={14} /><span>{s.name}</span>
      </div>
      <section className="wrap pdp">
        <div className="pdp__view">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'stone'} className={tab === 'stone' ? 'is-on' : ''} onClick={() => setTab('stone')}><ImageIcon size={16} /> Stone</button>
            <button role="tab" aria-selected={tab === 'room'} className={tab === 'room' ? 'is-on' : ''} onClick={() => setTab('room')}><Sofa size={16} /> In a room</button>
            <button role="tab" aria-selected={tab === 'close'} className={tab === 'close' ? 'is-on' : ''} onClick={() => setTab('close')}><Search size={16} /> Close-up</button>
          </div>
          <div className="pdp__stage" key={tab + idx}>
            {tab === 'stone' && <img src={photos[idx]?.src ?? s.cover.src} alt={photos[idx]?.alt ?? s.cover.alt} />}
            {tab === 'room' && <Scene room={kitchen ? 'kitchen' : 'living'} picks={kitchen ? { counter: s } : { floor: s }} title={`${s.name} granite in a ${kitchen ? 'kitchen' : 'living room'}`} />}
            {tab === 'close' && <img className="pdp__macro" src={s.macro.src} alt={s.macro.alt} />}
          </div>
          {tab === 'stone' && photos.length > 1 && (
            <div className="thumbs">
              {photos.map((p, i) => (
                <button key={p.src} type="button" className={i === idx ? 'is-on' : ''} onClick={() => setIdx(i)} aria-label={p.alt}><img src={p.src} alt="" loading="lazy" /></button>
              ))}
            </div>
          )}
        </div>

        <aside className="pdp__panel">
          <h1>{s.name}</h1>
          <p className="mute">{s.category.name} · {s.color.label}</p>
          <p className="lead">{s.desc}</p>

          <h2 className="label">Finish</h2>
          <div className="pills">{s.finishes.map((f) => <button key={f} type="button" className={`pill ${finish === f ? 'is-on' : ''}`} aria-pressed={finish === f} onClick={() => setFinish(f)}>{f}</button>)}</div>
          <h2 className="label">Thickness</h2>
          <div className="pills">{s.thickness.map((t) => <button key={t} type="button" className={`pill ${thick === t ? 'is-on' : ''}`} aria-pressed={thick === t} onClick={() => setThick(t)}>{t} mm</button>)}</div>

          <dl className="spec">
            <div><dt>Item code</dt><dd>{s.sku}</dd></div>
            <div><dt>Supply</dt><dd>Made to order, cut to your sizes</dd></div>
            <div><dt>Price</dt><dd>On request</dd></div>
          </dl>

          <div className="pdp__cta">
            <Link className="btn btn--red btn--block" to={priceLink}>Get my price <ArrowRight size={18} /></Link>
            <a className="btn btn--wa-line btn--block" target="_blank" rel="noopener noreferrer" href={wa(`Hello! Please share the price for ${s.name} (${s.sku}), ${finish}, ${thick} mm.`)}><WhatsAppIcon /> Chat on WhatsApp</a>
          </div>
          <Link className="tlink" to={`/visualizer?stone=${s.slug}`}><HomeIcon size={16} /> See it in my room <ArrowRight size={16} /></Link>
          <button type="button" className="tlink" disabled={!has(s.slug) && full} onClick={() => toggle(s.slug)}>
            {has(s.slug) ? <Check size={16} /> : <Columns2 size={16} />} {has(s.slug) ? 'Added to compare' : 'Compare with another stone'}
          </button>
        </aside>
      </section>

      <section className="wrap sec sec--tight grid g2">
        <Reveal className="card pad">
          <h2>At a glance</h2>
          <p className="mute sm">Indicative lab values, scored against the stones we stock.</p>
          <ul className="glance">
            {SPEC_ROWS.map((r) => {
              const v = specOf(s, r.key);
              return v ? <li key={r.key}><span>{r.label}</span><Dots n={v.score} /><small>{v.note}: {v.text}</small></li> : null;
            })}
          </ul>
        </Reveal>
        <Reveal className="card pad" delay={80}>
          <h2>Best used for</h2>
          <div className="usecards">
            {s.uses.map((u) => (
              <Link key={u.slug} to={`/where-to-use/${u.slug}`}>
                <img src={USE_ROOM[u.slug]} alt="" loading="lazy" />
                <span><UseIcon slug={u.slug} /> {u.label}</span>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="wrap sec sec--tight">
        <SectionHead title="Goes well with" sub={`Pair ${s.name} with a contrasting stone. Floor: ${s.name}. Wall: the partner stone.`} />
        <div className="grid g3">
          {pairsFor(s).map((p, i) => (
            <Reveal key={p.slug} delay={i * 80} className="card pairc">
              <div className="pairc__img"><Scene room="living" picks={{ floor: s, wall: p }} small title={`${s.name} floor with ${p.name} wall`} /></div>
              <div className="pairc__row">
                <img src={s.macro.src} alt="" /><span>{s.name}</span><b>+</b><img src={p.macro.src} alt="" /><Link to={`/stones/${p.slug}`}>{p.name}</Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {similar.length > 0 && (
        <section className="wrap sec sec--tight">
          <SectionHead title="Similar stones" />
          <div className="grid g4">{similar.map((x) => <StoneCard key={x.slug} s={x} />)}</div>
        </section>
      )}
      <CtaBand title={`Want ${s.name} in your home?`} to={priceLink} />
      <div className="pdp__sticky">
        <Link className="btn btn--red" to={priceLink}>Get my price</Link>
        <a className="btn btn--wa" target="_blank" rel="noopener noreferrer" href={wa(`Hello! Please share the price for ${s.name} (${s.sku}).`)}><WhatsAppIcon /> WhatsApp</a>
      </div>
    </>
  );
}
