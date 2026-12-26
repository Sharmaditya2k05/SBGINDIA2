import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bath, Box, CookingPot, Factory, Gem, Headset, Leaf, MousePointerClick, Ruler, Sofa, TrendingUp, Truck } from 'lucide-react';
import { allFinishes, allThickness, colors, featured, stone, stones } from '../data';
import { Scene } from '../components/Scene';
import { CtaBand, Reveal, SectionHead, SplitView, Swatch } from '../components/ui';

const STEPS = [
  [MousePointerClick, 'Pick your stone', 'Browse the range or try stones in a room.'],
  [Ruler, 'Share your sizes', 'Tell us the area, thickness and finish you need.'],
  [Factory, 'We cut and polish', 'Your order is made at our own factory.'],
  [Truck, 'Delivered to your site', 'Packed safely and sent to your city.'],
] as const;

const TRUST = [
  [Factory, 'Own Manufacturing', 'in Rajasthan'],
  [Gem, 'Assured', 'Quality'],
  [Truck, 'Pan-India', 'Delivery'],
  [Headset, 'Expert', 'Guidance'],
] as const;
const SPACES = [
  [CookingPot, 'Kitchen', 'kitchen'],
  [Sofa, 'Living Room', 'living'],
  [TrendingUp, 'Staircase', 'staircase'],
  [Bath, 'Bathroom', 'bathroom'],
  [Leaf, 'Outdoor', 'courtyard'],
] as const;

const RANGE = ['black-markino-granite-slab', 'imperial-red-granite-slab', 'jhansi-red-granite-slab', 'p-white-granite-slab', 'tan-brown-granite-slab'];

export default function Home() {
  const rail = useRef<HTMLDivElement>(null);
  const slide = (d: number) => rail.current?.scrollBy({ left: d * 320, behavior: 'smooth' });

  const [pair, setPair] = useState([stone('black-markino-granite-slab') ?? stones[0], stone('p-white-granite-slab') ?? stones[1]]);
  const strip = stones.filter((s, i, a) => a.findIndex((x) => x.color.slug === s.color.slug) === i || s.featured).slice(0, 8);
  const pick = (slug: string) => setPair(([a, b]) => (a.slug === slug || b.slug === slug ? [a, b] : [b, stone(slug)!]));

  return (
    <>
      <section className="show">
        <div className="wrap show__in">
          <p className="show__kick">Natural granite <i /> Direct from Rajsamand</p>
          <h1>Natural Stone <em>for Timeless Spaces</em></h1>
          <p className="show__lead">Premium granite, crafted at our own factory in Rajasthan. Durable, elegant and made for homes, projects and modern architecture.</p>
          <div className="row">
            <Link className="btn btn--red" to="/stones">Explore Stones <ArrowRight size={18} /></Link>
            <Link className="btn btn--ghost" to="/visualizer"><Box size={18} /> Try the Visualizer</Link>
          </div>
        </div>
        <ul className="wrap show__trust">
          {TRUST.map(([Icon, a, b]) => <li key={a}><Icon size={34} strokeWidth={1.2} aria-hidden="true" /><span>{a}<br />{b}</span></li>)}
        </ul>
      </section>

      <section className="xs">
        <div className="wrap">
          <div className="xs__head">
            <h2>Explore by Space</h2>
            <p>Find the perfect granite for every part of your home or project.</p>
            <div className="xs__nav">
              <button type="button" onClick={() => slide(-1)} aria-label="Previous spaces"><ArrowLeft size={18} /></button>
              <button type="button" className="is-red" onClick={() => slide(1)} aria-label="More spaces"><ArrowRight size={18} /></button>
            </div>
          </div>
          <div className="xs__rail" ref={rail}>
            {SPACES.map(([Icon, name, room]) => (
              <Link key={room} to={`/visualizer?room=${room}`} className="xs__card">
                <img src={`/img/space-${room}.webp`} alt="" loading="lazy" />
                <span><Icon size={26} strokeWidth={1.4} aria-hidden="true" /> {name} <i><ArrowRight size={15} /></i></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="hero">
        <SplitView
          hint
          leftLabel={pair[0].name}
          rightLabel={pair[1].name}
          left={<Scene room="living" picks={{ floor: pair[0] }} title={`Living room with ${pair[0].name} granite floor`} />}
          right={<Scene room="living" picks={{ floor: pair[1] }} title={`Living room with ${pair[1].name} granite floor`} />}
        />
        <div className="hero__copy">
          <p className="eyebrow">Granite, direct from our factory</p>
          <h1>See it in your home before you build.</h1>
          <p className="lead">Drag to compare. Pick any stone. Get your price in a day.</p>
          <div className="row">
            <Link className="btn btn--red" to="/visualizer">Try the visualizer <ArrowRight size={18} /></Link>
            <Link className="btn btn--glass" to="/stones">Browse stones</Link>
          </div>
        </div>
        <div className="hero__strip" aria-label="Change the stone">
          {strip.map((s) => <Swatch key={s.slug} s={s} size={44} label={false} active={pair.some((p) => p.slug === s.slug)} onClick={() => pick(s.slug)} />)}
        </div>
      </section>

      <section className="wrap sec sec--tight">
        <SectionHead title="Shop by colour" />
        <div className="colours">
          {colors.map((c) => {
            const sample = stones.find((s) => s.color.slug === c.slug)!;
            return (
              <Link key={c.slug} to={`/stones?color=${c.slug}`} className="colour">
                <img src={sample.macro.src} alt="" loading="lazy" />
                <b>{c.label}</b>
                <small>{c.count} {c.count === 1 ? 'stone' : 'stones'}</small>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="dark">
        <div className="wrap sec">
          <h2>From our factory to your home.</h2>
          <div className="grid g4 steps">
            {STEPS.map(([Icon, t, d], i) => (
              <Reveal key={t} delay={i * 90} className="step">
                <span className="step__n">{i + 1}</span>
                <Icon size={30} aria-hidden="true" />
                <h3>{t}</h3>
                <p>{d}</p>
              </Reveal>
            ))}
          </div>
          <div className="stats">
            <div><b>{stones.length}</b><span>stones in the range</span></div>
            <div><b>{colors.length}</b><span>colour families</span></div>
            <div><b>{allFinishes.length}</b><span>surface finishes</span></div>
            <div><b>{allThickness[0]}–{allThickness[allThickness.length - 1]} mm</b><span>thickness options</span></div>
          </div>
        </div>
      </section>

      <section className="wrap sec">
        <SectionHead title="A closer look" sub="Real slabs from our yard." link="/gallery" linkText="Open the gallery" />
        <div className="teaser">
          {featured.slice(0, 5).map((s) => (
            <Link key={s.slug} to="/gallery"><img src={s.cover.src} alt={s.cover.alt} loading="lazy" /><span className="tag">{s.name}</span></Link>
          ))}
        </div>
      </section>

      <section className="range">
        <div className="wrap range__in">
          <Reveal className="range__copy">
            <p className="range__kick">Our collection</p>
            <h2>Explore Our <em>Granite Range</em></h2>
            <p>A curated selection of premium granite, sourced and processed at our own factory in Rajsamand.</p>
            <Link className="btn range__btn" to="/stones">View All Stones <ArrowRight size={18} /></Link>
          </Reveal>
          <div className="range__grid">
            {RANGE.map((slug) => stone(slug)).filter(Boolean).map((s) => (
              <Link key={s!.slug} to={`/stones/${s!.slug}`} className="range__tile">
                <img src={s!.cover.src} alt={s!.cover.alt} loading="lazy" />
                <span>{s!.name} <i><ArrowRight size={15} /></i></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
