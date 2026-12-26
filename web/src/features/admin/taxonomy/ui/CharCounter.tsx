import './ui.css';

/**
 * "62 characters left" — turns amber when little is left and red, with the amount over, past the
 * limit. Put it in a `Field`'s `hint` so it is announced with the field.
 */
export function CharCounter({ length, max }: { length: number; max: number }) {
  const left = max - length;
  const state = left < 0 ? 'over' : left <= Math.max(5, Math.floor(max / 10)) ? 'low' : 'ok';
  return (
    <span className="tax-counter" data-state={state}>
      {left < 0
        ? `${String(-left)} ${-left === 1 ? 'character' : 'characters'} over the limit of ${String(max)}`
        : `${String(left)} ${left === 1 ? 'character' : 'characters'} left`}
    </span>
  );
}
