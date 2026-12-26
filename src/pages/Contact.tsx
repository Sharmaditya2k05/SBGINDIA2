import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp, ExternalLink, Home as HomeIcon, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { USES, WA_HELLO, mapsLink, site, stone, stones, tel, wa } from '../data';
import { PageHero, Swatch, UseIcon, WhatsAppIcon } from '../components/ui';

const NEEDS = [...USES.map((u) => ({ id: u.slug, label: u.slug === 'kitchen' ? 'Kitchen counter' : u.slug === 'landscaping' ? 'Outdoor' : u.name, img: u.img })), { id: 'unsure', label: 'Not sure', img: '' }];
const STEPS = ['What do you need?', 'Choose stone & area', 'Your details'];

export default function Contact() {
  const [sp] = useSearchParams();
  const preset = (sp.get('stone') || '').split(',').filter((s) => stone(s));
  const [step, setStep] = useState(preset.length ? 2 : 1);
  const [need, setNeed] = useState('');
  const [picked, setPicked] = useState<string[]>(preset);
  const [area, setArea] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [msg, setMsg] = useState([sp.get('note'), sp.get('finish') && `Finish: ${sp.get('finish')}`, Number(sp.get('thick')) > 0 && `Thickness: ${sp.get('thick')} mm`].filter(Boolean).join('. '));
  const [err, setErr] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  const needLabel = NEEDS.find((n) => n.id === need)?.label ?? 'Not specified';
  const stoneNames = picked.map((s) => stone(s)!.name).join(', ') || 'Please advise';
  const text = [
    'Hello Shree Balaji Granites! I would like a price.',
    `Requirement: ${needLabel}`,
    `Stone: ${stoneNames}`,
    area && `Approx. area: ${area} sq. ft.`,
    `Name: ${name}`,
    `Phone: ${phone}`,
    `City: ${city}`,
    msg && `Note: ${msg}`,
  ].filter(Boolean).join('\n');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (name.trim().length < 2) er.name = 'Please enter your name.';
    if (phone.replace(/\D/g, '').length < 10) er.phone = 'Please enter a 10-digit phone number.';
    if (city.trim().length < 2) er.city = 'Please enter your city.';
    setErr(er);
    if (Object.keys(er).length) return;
    setDone(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHero title="Get your price in one working day." sub="Tell us your requirement and our team will get back to you with the best quote." img="/img/hero-contact.webp" />
      <section className="wrap sec sec--tight contact" id="enquiry">
        <div className="card pad contact__form">
          {done ? (
            <div className="done">
              <span className="done__tick"><Check size={34} /></span>
              <h2>Your enquiry is ready to send.</h2>
              <p className="mute">Tap the button below to send it to our team on WhatsApp. We reply within one working day.</p>
              <dl className="spec">
                <div><dt>Requirement</dt><dd>{needLabel}</dd></div>
                <div><dt>Stone</dt><dd>{stoneNames}</dd></div>
                {area && <div><dt>Approx. area</dt><dd>{area} sq. ft.</dd></div>}
                <div><dt>Name</dt><dd>{name}</dd></div>
                <div><dt>Phone</dt><dd>{phone}</dd></div>
                <div><dt>City</dt><dd>{city}</dd></div>
              </dl>
              <a className="btn btn--wa btn--block" href={wa(text)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Send on WhatsApp</a>
              <a className="btn btn--line btn--block" href={`mailto:${site.email}?subject=${encodeURIComponent('Price enquiry: ' + stoneNames)}&body=${encodeURIComponent(text)}`}><Mail size={18} /> Send by email instead</a>
              <div className="row row--center">
                <button type="button" className="tlink" onClick={() => setDone(false)}><ArrowLeft size={16} /> Edit details</button>
                <Link className="tlink" to="/"><HomeIcon size={16} /> Back to home</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <ol className="stepper">
                {STEPS.map((t, i) => (
                  <li key={t} className={step === i + 1 ? 'is-on' : step > i + 1 ? 'is-done' : ''}>
                    <button type="button" onClick={() => setStep(i + 1)}><span>{step > i + 1 ? <Check size={16} /> : i + 1}</span>{t}</button>
                  </li>
                ))}
              </ol>
              <div className="fstep" key={step}>
                {step === 1 && (
                  <>
                    <h2>What do you need?</h2>
                    <p className="mute">Select the space where you would like to use granite.</p>
                    <div className="needs" role="radiogroup" aria-label="What do you need?">
                      {NEEDS.map((n) => (
                        <button key={n.id} type="button" role="radio" aria-checked={need === n.id} className={`need ${need === n.id ? 'is-on' : ''}`} onClick={() => setNeed(n.id)}>
                          {n.img ? <img src={n.img} alt="" loading="lazy" /> : <span className="need__q"><CircleHelp size={34} /></span>}
                          <span>{n.id === 'unsure' ? <CircleHelp size={18} /> : <UseIcon slug={n.id} size={18} />} {n.label}</span>
                          {need === n.id && <i><Check size={14} /></i>}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="btn btn--red btn--wide" onClick={() => setStep(2)}>Next: Choose stone & area <ArrowRight size={18} /></button>
                  </>
                )}
                {step === 2 && (
                  <>
                    <h2>Choose a stone and enter the area</h2>
                    <p className="mute">Pick one or more stones, or skip this if you want our advice.</p>
                    <div className="swrow swrow--wrap">
                      {stones.map((s) => <Swatch key={s.slug} s={s} active={picked.includes(s.slug)} onClick={() => setPicked((p) => (p.includes(s.slug) ? p.filter((x) => x !== s.slug) : [...p, s.slug]))} />)}
                    </div>
                    <label className="field field--sm">Approximate area (sq. ft.)
                      <input inputMode="numeric" value={area} onChange={(e) => setArea(e.target.value.replace(/[^\d.]/g, ''))} placeholder="e.g. 300" />
                    </label>
                    <div className="row row--between">
                      <button type="button" className="tlink" onClick={() => setStep(1)}><ArrowLeft size={16} /> Back</button>
                      <button type="button" className="btn btn--red" onClick={() => setStep(3)}>Next: Your details <ArrowRight size={18} /></button>
                    </div>
                  </>
                )}
                {step === 3 && (
                  <>
                    <h2>Your details</h2>
                    <p className="mute">Share your contact details so we can send you the quote.</p>
                    <div className="fgrid">
                      <label className="field">Full name
                        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!err.name} />
                        {err.name && <small className="err">{err.name}</small>}
                      </label>
                      <label className="field">Phone number
                        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" inputMode="tel" aria-invalid={!!err.phone} />
                        {err.phone && <small className="err">{err.phone}</small>}
                      </label>
                      <label className="field">City
                        <input value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" aria-invalid={!!err.city} />
                        {err.city && <small className="err">{err.city}</small>}
                      </label>
                      <label className="field field--full">Message (optional)
                        <textarea rows={3} maxLength={250} value={msg} onChange={(e) => setMsg(e.target.value)} />
                        <small className="mute">{msg.length} / 250</small>
                      </label>
                    </div>
                    <div className="row row--between">
                      <button type="button" className="tlink" onClick={() => setStep(2)}><ArrowLeft size={16} /> Back</button>
                      <button type="submit" className="btn btn--red">Send enquiry <ArrowRight size={18} /></button>
                    </div>
                  </>
                )}
              </div>
              <p className="nospam"><ShieldCheck size={16} /> No spam. We only contact you about your enquiry.</p>
            </form>
          )}
        </div>

        <aside className="contact__side">
          <a className="card ccard" href={tel}><span className="ccard__i"><Phone size={20} /></span><span><b>Call us</b>{site.phone}</span><ChevronRight size={18} /></a>
          <a className="card ccard" href={wa(WA_HELLO)} target="_blank" rel="noopener noreferrer"><span className="ccard__i ccard__i--wa"><WhatsAppIcon size={20} /></span><span><b>Chat on WhatsApp</b>{site.phone}</span><ChevronRight size={18} /></a>
          <a className="card ccard" href={`mailto:${site.email}`}><span className="ccard__i"><Mail size={20} /></span><span><b>Email us</b>{site.email}</span><ChevronRight size={18} /></a>
          <div className="card pad">
            <b className="ccard__h"><MapPin size={18} /> Our factory</b>
            <p className="mute">{site.address.split('\n').map((l) => <span key={l}>{l}<br /></span>)}</p>
          </div>
          <div className="card contact__map">
            <iframe title="Map showing the Shree Balaji Granites factory" src={site.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <a className="btn btn--line btn--sm" href={mapsLink} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> View on Google Maps</a>
          </div>
        </aside>
      </section>
    </>
  );
}
