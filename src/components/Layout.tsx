import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronDown, Download, Mail, MapPin, Menu, Moon, Phone, Search, Sun, X } from 'lucide-react';
import { USES, WA_HELLO, colors, site, stone, tel, wa } from '../data';
import { useCompare, useTheme } from '../store';
import { WhatsAppIcon } from './ui';

const SUB: Record<string, [string, string, string?][]> = {
  '/stones': [['/stones', 'All stones'], ...colors.map((c): [string, string, string] => [`/stones?color=${c.slug}`, `${c.label} granite`, c.hex])],
  '/where-to-use': USES.map((u): [string, string] => [`/where-to-use/${u.slug}`, u.name]),
};
const NAV = [
  ['/stones', 'Stones'],
  ['/visualizer', 'Visualizer'],
  ['/compare', 'Compare'],
  ['/where-to-use', 'Where to use'],
  ['/gallery', 'Gallery'],
  ['/factory', 'Our factory'],
  ['/contact', 'Contact'],
];

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Shree Balaji Granites, home">
      <img src="/sbg-logo-320.webp" alt="" width="78" height="48" />
      <span><b>Shree Balaji Granites</b><small>Rajsamand, Rajasthan</small></span>
    </Link>
  );
}

function CompareBar() {
  const { list, remove, clear } = useCompare();
  const { pathname } = useLocation();
  if (!list.length || pathname === '/compare') return null;
  return (
    <div className="cbar" role="region" aria-label="Stones selected to compare">
      <div className="cbar__thumbs">
        {list.map((slug) => {
          const s = stone(slug);
          return s ? (
            <button key={slug} type="button" onClick={() => remove(slug)} title={`Remove ${s.name}`}>
              <img src={s.macro.src} alt={s.name} />
            </button>
          ) : null;
        })}
      </div>
      <span>{list.length} {list.length === 1 ? 'stone' : 'stones'} selected</span>
      {list.length >= 2 ? (
        <Link className="btn btn--red btn--sm" to="/compare">Compare now <ArrowRight size={16} /></Link>
      ) : (
        <span className="cbar__hint">Pick one more</span>
      )}
      <button type="button" className="icon-btn" onClick={clear} aria-label="Clear selection"><X size={16} /></button>
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const { pathname, hash } = useLocation();
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    setOpen(false);
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setHidden(y > 160 && y > last);
      setAtTop(y < 40);
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className={`hdr ${hidden && !open ? 'hdr--hide' : ''} ${pathname === '/' && atTop ? 'hdr--over' : ''}`}>
        <div className="wrap hdr__in">
          <Brand />
          <nav className="nav" aria-label="Main">
            {NAV.map(([to, label]) =>
              SUB[to] ? (
                <div className="nav__dd" key={to}>
                  <NavLink to={to}>{label} <ChevronDown size={14} aria-hidden="true" /></NavLink>
                  <div className="nav__menu">{SUB[to].map(([h, l, img]) => <Link key={h} to={h}>{img && <i style={{ background: img }} />}{l}</Link>)}</div>
                </div>
              ) : (
                <NavLink key={to} to={to}>{label}</NavLink>
              ),
            )}
          </nav>
          <Link className="icon-btn hdr__cta hdr__search" to="/stones" aria-label="Search stones"><Search size={18} /></Link>
          <Link className="btn btn--red btn--sm hdr__cta" to="/contact">Get my price <ArrowRight size={16} /></Link>
          <button type="button" className="icon-btn hdr__search hdr__theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title={theme === 'dark' ? 'Light theme' : 'Dark theme'}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" className="icon-btn hdr__menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
        </div>
      </header>

      {open && (
        <div className="mmenu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mmenu__top">
            <Brand />
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close menu"><X size={22} /></button>
          </div>
          <nav aria-label="Mobile">
            {NAV.map(([to, label], i) => (
              <NavLink key={to} to={to} style={{ animationDelay: `${i * 40}ms` }}>{label} <ArrowRight size={18} /></NavLink>
            ))}
          </nav>
          <div className="mmenu__tools">
            <button type="button" className="btn btn--line btn--sm" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />} {theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </button>
            <a className="btn btn--line btn--sm" href="/sbg-catalogue.pdf" download><Download size={16} /> Download catalogue (PDF)</a>
          </div>
          <div className="mmenu__cta">
            <Link className="btn btn--red" to="/contact">Get my price <ArrowRight size={18} /></Link>
            <a className="btn btn--wa" href={wa(WA_HELLO)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Chat on WhatsApp</a>
          </div>
        </div>
      )}

      <main id="main"><Outlet /></main>

      <footer className="ftr">
        <div className="wrap ftr__in">
          <div>
            <div className="ftr__brand"><img src="/sbg-logo-320.webp" alt="" width="104" height="64" className="ftr__logo" /><b>Shree Balaji Granites</b></div>
            <p>Granite slabs, tiles and countertops, cut and polished at our own factory in Rajsamand, Rajasthan.</p>
            <div className="row">
              <a className="btn btn--ghost btn--sm" href="/sbg-catalogue.pdf" download><Download size={16} /> Catalogue (PDF)</a>
            </div>
          </div>
          <div>
            <h3>Explore</h3>
            <ul className="ftr__links">{NAV.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}<li><Link to="/legal">Legal disclaimer</Link></li></ul>
          </div>
          <div>
            <h3>Reach us</h3>
            <ul className="ftr__reach">
              <li><MapPin size={20} strokeWidth={1.5} /><span>{site.address.split('\n').map((l) => <span key={l}>{l}<br /></span>)}</span></li>
              <li><Phone size={20} strokeWidth={1.5} /><a href={tel}>{site.phone}</a></li>
              <li><Mail size={20} strokeWidth={1.5} /><a href={`mailto:${site.email}`}>{site.email}</a></li>
            </ul>
          </div>
        </div>
        <div className="wrap ftr__base">© {new Date().getFullYear()} M/s Shree Balaji Granites. Stone is natural: colour and pattern vary from slab to slab.</div>
      </footer>

      <CompareBar />
      <div className="bbar">
        <Link className="btn btn--red" to="/contact">Get my price</Link>
        <a className="btn btn--wa" href={wa(WA_HELLO)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a>
      </div>
      <a className="fab" href={wa(WA_HELLO)} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><WhatsAppIcon size={26} /></a>
    </>
  );
}
