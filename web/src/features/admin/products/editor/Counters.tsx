/** "42 / 60 recommended" — turns into a gentle warning past the goal, and an error past the limit. */
export function CharCounter({ length, goal, max }: { length: number; goal: number; max: number }) {
  const state = length > max ? 'over' : length > goal ? 'long' : 'ok';
  return (
    <span className="adm-counter" data-state={state}>
      {length} / {goal} recommended
      {state === 'long' ? ' — search engines may cut it short' : ''}
      {state === 'over' ? ` — the limit is ${String(max)}` : ''}
    </span>
  );
}

/** "120 / 280" — a hard limit. */
export function LengthHint({ length, max }: { length: number; max: number }) {
  return (
    <span className="adm-counter" data-state={length > max ? 'over' : 'ok'}>
      {length} / {max} characters
    </span>
  );
}
