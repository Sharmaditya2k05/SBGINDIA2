import type { Stone } from '../data';

export type Room = 'kitchen' | 'living' | 'staircase' | 'bathroom' | 'courtyard';
export type Slot = 'counter' | 'floor' | 'wall';
export type Picks = Partial<Record<Slot, Stone>>;

/* Each room is a real-looking photo with blank white surfaces. Every stone has a
   pre-rendered transparent layer per surface (public/rooms/<room>/<slot>-<slug>.webp)
   that is stacked on top. x / y are hotspot positions in % of the photo. */
export const ROOMS: { id: Room; name: string; slots: { key: Slot; label: string; x: number; y: number }[] }[] = [
  { id: 'kitchen', name: 'Kitchen', slots: [{ key: 'counter', label: 'Countertop', x: 50, y: 51 }, { key: 'floor', label: 'Floor', x: 10, y: 86 }, { key: 'wall', label: 'Backsplash', x: 30, y: 36 }] },
  { id: 'living', name: 'Living room', slots: [{ key: 'floor', label: 'Floor', x: 55, y: 88 }, { key: 'wall', label: 'Feature wall', x: 42, y: 24 }] },
  { id: 'staircase', name: 'Staircase', slots: [{ key: 'counter', label: 'Steps', x: 52, y: 56 }, { key: 'floor', label: 'Floor', x: 82, y: 86 }, { key: 'wall', label: 'Wall', x: 24, y: 9 }] },
  { id: 'bathroom', name: 'Bathroom', slots: [{ key: 'counter', label: 'Vanity top', x: 68, y: 61 }, { key: 'floor', label: 'Floor', x: 50, y: 95 }, { key: 'wall', label: 'Wall', x: 22, y: 18 }] },
  { id: 'courtyard', name: 'Courtyard', slots: [{ key: 'floor', label: 'Paving', x: 45, y: 80 }, { key: 'wall', label: 'Wall cladding', x: 66, y: 32 }] },
];
export const roomOf = (id: string | null | undefined) => ROOMS.find((r) => r.id === id) ?? ROOMS[0];

export function Scene({ room, picks, evening, title, small }: { room: Room; picks: Picks; evening?: boolean; title?: string; small?: boolean }) {
  const suf = small ? '-s' : '';
  return (
    <div className={`scene ${evening ? 'is-evening' : ''}`} role={title ? 'img' : 'presentation'} aria-label={title || undefined}>
      <img src={`/rooms/${room}${suf}.webp`} alt="" draggable={false} />
      {roomOf(room).slots.map(({ key }) =>
        picks[key] ? <img key={key} src={`/rooms/${room}/${key}-${picks[key]!.slug}${suf}.webp`} alt="" draggable={false} /> : null,
      )}
    </div>
  );
}
