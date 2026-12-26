import { useState } from 'react';
import { ArrowRight, BadgeIndianRupee, Box, Gem, MapPin, Mountain, Play, Ruler, Scissors, ScanSearch, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { allFinishes, allThickness, colors, mapsLink, site, stones } from '../data';
import { CtaBand, Reveal } from '../components/ui';

const FLOW = [
  [Mountain, 'Raw block', 'Granite blocks are chosen for colour and soundness.'],
  [Scissors, 'Cutting', 'Blocks are sawn into slabs of the thickness you need.'],
  [Sparkles, 'Polishing', 'Each slab is finished: polished, honed, flamed or leathered.'],
  [ScanSearch, 'Quality check', 'Slabs are checked for colour, finish and soundness.'],
  [Box, 'Packing and dispatch', 'Packed safely and sent to your site.'],
] as const;
const WHY = [
  [BadgeIndianRupee, 'Factory prices', 'You buy from the maker, with no middlemen.'],
  [Ruler, 'Custom sizes', 'Slabs, tiles and countertops cut to your sizes.'],
  [ShieldCheck, 'Consistent quality', 'Processed and checked at our own factory.'],
  [Truck, 'Delivery to your site', 'Ask us about delivery to your city.'],
] as const;

export default function Factory() {
  const [play, setPlay] = useState(false);
  return (
    <>
      <section className="fhero">
        {play ? (
          <video src="/img/factory.mp4" poster="/img/factory-poster.webp" controls autoPlay muted loop playsInline />
        ) : (
          <>
            <img src="/img/factory.webp" alt="Granite blocks being moved at a quarry" />
            <div className="wrap fhero__in">
              <h1>Cut, polished and checked by us.</h1>
              <p className="lead">From granite block to finished slab, all at our own factory in Rajsamand, Rajasthan.</p>
              <button type="button" className="playbtn" onClick={() => setPlay(true)} aria-label="Play the factory film"><Play size={26} /></button>
            </div>
          </>
        )}
      </section>

      <section className="wrap sec story">
        <Reveal>
          <h2>Our story</h2>
          <p>Shree Balaji Granites makes granite slabs, tiles, countertops and paving stones at its own factory in the RIICO Industrial Area, Baggad, in Rajsamand district, Rajasthan.</p>
          <p>Because we cut and polish the stone ourselves, you deal directly with the people who make it. Tell us your sizes, and we finish each piece to order.</p>
        </Reveal>
        <Reveal delay={100}><img src="/img/counter.avif" alt="Polished granite surface" loading="lazy" /></Reveal>
      </section>

      <section className="wrap sec sec--tight">
        <h2>From block to slab</h2>
        <ol className="flow">
          {FLOW.map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 80} className="card flow__step">
              <span className="num">{i + 1}</span>
              <Icon size={30} aria-hidden="true" />
              <h3>{t}</h3>
              <p className="mute">{d}</p>
            </Reveal>
          ))}
        </ol>
        <div className="stats stats--light card">
          <div><b>{stones.length}</b><span>stones in the range</span></div>
          <div><b>{colors.length}</b><span>colour families</span></div>
          <div><b>{allFinishes.length}</b><span>surface finishes</span></div>
          <div><b>{allThickness[0]}–{allThickness[allThickness.length - 1]} mm</b><span>thickness options</span></div>
        </div>
      </section>

      <section className="wrap sec sec--tight">
        <h2>Why buy direct from us?</h2>
        <div className="grid g4 why">
          {WHY.map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 70} className="why__item"><Icon size={30} aria-hidden="true" /><div><h3>{t}</h3><p className="mute">{d}</p></div></Reveal>
          ))}
        </div>
      </section>

      <section className="wrap sec sec--tight visit">
        <iframe title="Map showing the Shree Balaji Granites factory" src={site.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        <div>
          <h2>Visit our factory</h2>
          <p className="visit__addr"><MapPin size={20} /><span>{site.address.split('\n').map((l) => <span key={l}>{l}<br /></span>)}</span></p>
          <p className="mute"><Gem size={16} /> See the slabs in person before you decide.</p>
          <a className="btn btn--red" href={mapsLink} target="_blank" rel="noopener noreferrer">Plan a visit <ArrowRight size={18} /></a>
        </div>
      </section>
      <CtaBand title="Ready to choose your stone?" text="Tell us about your requirement and get a quick, customised price from our factory." />
    </>
  );
}
