import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, ThumbsUp } from 'lucide-react';
import { USES, faqs, stone, stonesFor, use as findUse } from '../data';
import { Scene } from '../components/Scene';
import { CtaBand, PageHero, Reveal, SectionHead, SplitView, StoneCard, UseIcon } from '../components/ui';

export function WhereToUse() {
  const [on, setOn] = useState(USES[0].slug);
  const cur = findUse(on)!;
  return (
    <>
      <PageHero title="One stone, every part of your home." sub="Durable, beautiful and versatile. Granite works indoors and outdoors." img="/img/hero-uses.webp" />
      <section className="wrap sec sec--tight">
        <div className="house card">
          <div className="house__img" key={cur.slug}>
            <img src={cur.img} alt="" />
            <div className="house__card">
              <b><UseIcon slug={cur.slug} /> {cur.name}</b>
              <p>{cur.line}</p>
              <Link className="tlink" to={`/where-to-use/${cur.slug}`}>See {cur.name.toLowerCase()} stones <ArrowRight size={16} /></Link>
            </div>
          </div>
          <div className="house__list" role="tablist" aria-label="Parts of the home">
            {USES.map((u, i) => (
              <button key={u.slug} role="tab" aria-selected={on === u.slug} className={on === u.slug ? 'is-on' : ''} onClick={() => setOn(u.slug)} onMouseEnter={() => setOn(u.slug)}>
                <span className="num">{i + 1}</span>{u.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap sec sec--tight userows">
        {USES.map((u, i) => (
          <Reveal key={u.slug} className="card userow">
            <img src={u.img} alt="" loading="lazy" />
            <div>
              <h2><span className="num">{i + 1}</span>{u.name}</h2>
              <p className="mute">{u.line}</p>
            </div>
            <div className="userow__rec">
              <small>Recommended stones</small>
              <div>{stonesFor(u.slug).slice(0, 3).map((s) => <Link key={s.slug} to={`/stones/${s.slug}`} title={s.name}><img src={s.macro.src} alt={s.name} loading="lazy" /></Link>)}</div>
              <Link className="tlink" to={`/where-to-use/${u.slug}`}>See {u.name.toLowerCase()} stones <ArrowRight size={16} /></Link>
            </div>
          </Reveal>
        ))}
      </section>
      <CtaBand title="Not sure which stone fits?" text="Share your space and requirement, and we will help you choose the right granite." />
    </>
  );
}

const EDGES: [string, string, string][] = [
  ['Straight edge', 'Clean and modern.', 'M4 10h70v22H4z'],
  ['Bevelled edge', 'A subtle, stylish angle.', 'M4 10h58l12 10v12H4z'],
  ['Bullnose edge', 'Smooth, rounded and safe.', 'M4 10h59a11 11 0 0 1 0 22H4z'],
];
const ICONS = [ShieldCheck, Sparkles, ThumbsUp];

export function UseDetail() {
  const { slug } = useParams();
  const u = findUse(slug);
  if (!u) {
    return <section className="wrap sec center"><h1>We could not find that page.</h1><Link className="btn btn--red" to="/where-to-use">Where to use granite</Link></section>;
  }
  const list = stonesFor(u.slug);
  const light = list.find((s) => ['white', 'grey', 'pink'].includes(s.color.slug)) ?? stone('p-white-granite-slab')!;
  const dark = list.find((s) => ['black', 'brown', 'red'].includes(s.color.slug) && s.slug !== light.slug) ?? stone('black-markino-granite-slab')!;
  const qa = faqs[u.slug]?.faq ?? [];
  return (
    <>
      <PageHero title={`${u.title}.`} sub={u.line} img={u.img}>
        <Link className="btn btn--red" to={`/visualizer?room=${u.room}`}>See it in my {u.slug === 'kitchen' ? 'kitchen' : 'space'} <ArrowRight size={18} /></Link>
      </PageHero>

      <section className="wrap sec sec--tight">
        <div className="grid g3 benefits card">
          {u.benefits.map(([t, d], i) => {
            const I = ICONS[i];
            return <Reveal key={t} delay={i * 80} className="benefit"><I size={30} aria-hidden="true" /><div><h3>{t}</h3><p className="mute">{d}</p></div></Reveal>;
          })}
        </div>
      </section>

      <section className="wrap sec sec--tight">
        <SectionHead title={`Best stones for ${u.name.toLowerCase()}`} link={`/stones?use=${u.slug}`} linkText="View all" />
        <div className="grid g4">{list.slice(0, 4).map((s) => <StoneCard key={s.slug} s={s} />)}</div>
      </section>

      <section className="wrap sec sec--tight lod">
        <div>
          <h2>Light or dark?</h2>
          <p className="mute">Drag the handle to see how the stone colour changes the look of the same space.</p>
          <Link className="tlink" to={`/compare`}>Compare stones in detail <ArrowRight size={16} /></Link>
        </div>
        <div className="lod__view">
          <SplitView
            leftLabel={light.name} rightLabel={dark.name}
            left={<Scene room={u.room} picks={{ [u.slot]: light }} title={`${u.name} with ${light.name}`} />}
            right={<Scene room={u.room} picks={{ [u.slot]: dark }} title={`${u.name} with ${dark.name}`} />}
          />
        </div>
      </section>

      {u.slug === 'kitchen' && (
        <section className="wrap sec sec--tight">
          <SectionHead title="Popular countertop edges" sub="Choose an edge that fits your kitchen style." />
          <div className="grid g3">
            {EDGES.map(([t, d, path]) => (
              <div key={t} className="card edge">
                <svg viewBox="0 0 80 42" aria-hidden="true"><path d={path} /></svg>
                <div><h3>{t}</h3><p className="mute">{d}</p></div>
              </div>
            ))}
          </div>
        </section>
      )}

      {qa.length > 0 && (
        <section className="wrap sec sec--tight">
          <SectionHead title="Common questions" />
          <div className="faq">
            {qa.map((x) => <details key={x.q} className="card"><summary>{x.q}</summary><p>{x.a}</p></details>)}
          </div>
        </section>
      )}
      <CtaBand title={`Ready to plan your ${u.slug === 'kitchen' ? 'kitchen' : 'project'}?`} text="Share your requirement and get a quick, customised price from our team." />
    </>
  );
}
