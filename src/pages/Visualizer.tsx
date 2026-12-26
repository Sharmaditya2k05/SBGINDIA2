import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bookmark, Camera, Check, Columns2, Moon, Share2, Sun } from 'lucide-react';
import { stone, stones, type Stone } from '../data';
import { useCompare } from '../store';
import { ROOMS, Scene, roomOf, type Picks, type Room, type Slot } from '../components/Scene';
import { Swatch } from '../components/ui';

const DEFAULT: Record<Slot, string> = { counter: 'tan-brown-granite-slab', floor: 'chima-pink-granite-slab', wall: 'crystal-green-granite-slab' };
const KEY = 'sbg-look';
type Look = { room: Room; picks: Record<Slot, string> };

function load(): Look | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

export default function Visualizer() {
  const [sp] = useSearchParams();
  const saved = useMemo(load, []);
  const [room, setRoom] = useState<Room>(roomOf(sp.get('room') ?? saved?.room).id);
  const [picks, setPicks] = useState<Record<Slot, string>>(() => {
    const base = { ...DEFAULT, ...(saved?.picks ?? {}) };
    (['counter', 'floor', 'wall'] as Slot[]).forEach((k) => {
      const v = sp.get(k);
      if (v && stone(v)) base[k] = v;
    });
    return base;
  });
  const def = roomOf(room);
  const [slot, setSlot] = useState<Slot>(def.slots[0].key);
  const [evening, setEvening] = useState(false);
  const [after, setAfter] = useState(true);
  const [note, setNote] = useState('');
  const { replace } = useCompare();

  useEffect(() => {
    const s = sp.get('stone');
    if (s && stone(s)) setPicks((p) => ({ ...p, [roomOf(room).slots[0].key]: s }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!def.slots.some((x) => x.key === slot)) setSlot(def.slots[0].key);
  }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(''), 2600);
    return () => clearTimeout(t);
  }, [note]);

  const live = def.slots.map((x) => ({ ...x, stone: stone(picks[x.key]) as Stone }));
  const scenePicks: Picks = after ? Object.fromEntries(live.map((x) => [x.key, x.stone])) : {};
  const activeLabel = def.slots.find((x) => x.key === slot)?.label ?? '';
  const lookText = live.map((x) => `${x.label}: ${x.stone.name}`).join(', ');
  const share = async () => {
    const url = `${location.origin}/visualizer?room=${room}&${live.map((x) => `${x.key}=${x.stone.slug}`).join('&')}`;
    try {
      if (navigator.share) await navigator.share({ title: 'My granite look', url });
      else {
        await navigator.clipboard.writeText(url);
        setNote('Link copied');
      }
    } catch {
      setNote('Could not share. Copy the address bar instead.');
    }
  };
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ room, picks }));
      setNote('Look saved on this device');
    } catch {
      setNote('Could not save on this device');
    }
  };

  return (
    <section className="viz">
      <div className="wrap">
        <div className="viz__bar">
          <h1>See it in your home</h1>
          <div className="viz__tools">
            <div className="seg" role="group" aria-label="Lighting">
              <button type="button" className={!evening ? 'is-on' : ''} aria-pressed={!evening} onClick={() => setEvening(false)}><Sun size={15} /> Day</button>
              <button type="button" className={evening ? 'is-on' : ''} aria-pressed={evening} onClick={() => setEvening(true)}><Moon size={15} /> Evening</button>
            </div>
            <label className="toggle">Before<input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} /><i />After</label>
            <Link className="btn btn--line btn--sm" to="/compare" onClick={() => live.slice(0, 2).forEach((x, i) => replace(i, x.stone.slug))}><Columns2 size={15} /> Compare</Link>
            <button type="button" className="btn btn--line btn--sm" onClick={save}><Bookmark size={15} /> Save</button>
            <button type="button" className="btn btn--line btn--sm" onClick={share}><Share2 size={15} /> Share</button>
          </div>
        </div>

        <div className="viz__grid">
          <aside className="card viz__rooms">
            <h2 className="label">Choose a room</h2>
            <div className="viz__roomlist">
              {ROOMS.map((r) => (
                <button key={r.id} type="button" className={`roombtn ${room === r.id ? 'is-on' : ''}`} aria-pressed={room === r.id} onClick={() => setRoom(r.id)}>
                  <span className="roombtn__img"><Scene room={r.id} picks={{}} small /></span>
                  {r.name}
                  {room === r.id && <Check size={16} />}
                </button>
              ))}
            </div>
            <Link className="btn btn--line btn--sm btn--block" to="/visualizer/upload"><Camera size={16} /> Upload my own room photo</Link>
          </aside>

          <div className="viz__stage">
            <div className="viz__scene" key={room}>
              <Scene room={room} picks={scenePicks} evening={evening} title={`${def.name} with ${lookText}`} />
              {after && def.slots.map((x) => (
                <button key={x.key} type="button" className={`hot ${slot === x.key ? 'is-on' : ''}`} style={{ left: `${x.x}%`, top: `${x.y}%` }} onClick={() => setSlot(x.key)} aria-label={`Change ${x.label}`}>
                  <i />
                  {slot === x.key && <span>{x.label}: {stone(picks[x.key])?.name}</span>}
                </button>
              ))}
            </div>
            <div className="card viz__picker">
              <div className="seg seg--red" role="tablist" aria-label="Surface">
                {def.slots.map((x) => <button key={x.key} role="tab" aria-selected={slot === x.key} className={slot === x.key ? 'is-on' : ''} onClick={() => { setSlot(x.key); setAfter(true); }}>{x.label}</button>)}
              </div>
              <div className="swrow" aria-label={`Stones for ${activeLabel}`}>
                {stones.map((s) => <Swatch key={s.slug} s={s} active={picks[slot] === s.slug} onClick={() => { setPicks((p) => ({ ...p, [slot]: s.slug })); setAfter(true); }} />)}
              </div>
            </div>
          </div>

          <aside className="card viz__look">
            <h2 className="label">Your look</h2>
            <ul>
              {live.map((x) => (
                <li key={x.key}>
                  <button type="button" onClick={() => setSlot(x.key)}>
                    <img src={x.stone.macro.src} alt="" />
                    <span><small>{x.label}</small>{x.stone.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Link className="btn btn--red btn--block" to={`/contact?stone=${[...new Set(live.map((x) => x.stone.slug))].join(',')}&note=${encodeURIComponent(`${def.name} look. ${lookText}`)}`}>Get price for this look <ArrowRight size={16} /></Link>
            <p className="mute sm">This is an illustration to help you choose. Real slabs vary in colour and pattern.</p>
          </aside>
        </div>
      </div>
      <div className={`toast ${note ? 'is-on' : ''}`} role="status">{note}</div>
    </section>
  );
}
