import { Plus, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import { MoveButtons } from '@/features/admin/taxonomy/ui/MoveButtons';
import { Thumb } from '@/features/admin/taxonomy/ui/Thumb';
import { useRemoveFocus } from '@/features/admin/taxonomy/ui/use-remove-focus';
import { FeaturedPicker } from './FeaturedPicker';
import { ChangedBanner, PanelFooter, SaveError } from './PanelFooter';
import { FEATURED_MAX, HOME_SHOWCASE_SIZE } from './use-featured-section';
import type { FeaturedSection } from './use-featured-section';
import './content.css';

/**
 * The stones featured on the home page, in the order they appear. The first few are on the home
 * page itself; all of them are under *Featured* in the shop. Saving replaces the whole set: a stone
 * removed here stops being featured everywhere.
 */
export function FeaturedPanel({ section }: { section: FeaturedSection }) {
  const [picking, setPicking] = useState(false);
  const { rows } = section;
  const featuredIds = useMemo(() => new Set(rows.map((row) => row.id)), [rows]);
  const list = useRef<HTMLOListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  // removing a row takes the pressed button with it: focus goes to the row that took its place
  const removed = useRemoveFocus(list, addButton, '[data-remove]', rows.length);

  return (
    <Panel
      title="Featured stones"
      description={`Choose up to ${String(FEATURED_MAX)} stones. The home page shows the first ${String(HOME_SHOWCASE_SIZE)}, in this order. All of them also show under “Featured” in the shop.`}
    >
      {section.conflict ? <ChangedBanner what="featured stones" onReload={section.reload} /> : null}

      {rows.length === 0 ? (
        <p className="cnt-empty">
          No stones are featured. Until you pick some, the home page shows the first stones from the
          shop instead.
        </p>
      ) : (
        <ol ref={list} className="cnt-featured" aria-label="Featured stones, in order">
          {rows.map((row, index) => {
            const onHome = index < HOME_SHOWCASE_SIZE;
            return (
              <li key={row.id} className="cnt-featured__row">
                <span className="cnt-featured__pos" aria-hidden="true">
                  {index + 1}
                </span>
                <Thumb url={row.coverThumb?.url} color={row.coverThumb?.dominantColor} size={56} />
                <div className="cnt-featured__text">
                  <span className="cnt-featured__name">{row.name}</span>
                  <span className="tax-sub">
                    {row.sku} · {row.category.name}
                  </span>
                </div>
                <StatusPill tone={onHome ? 'accent' : 'neutral'}>
                  {onHome ? 'On the home page' : 'Shop only'}
                </StatusPill>
                <div className="cnt-featured__controls">
                  <MoveButtons
                    label={row.name}
                    canMoveUp={index > 0}
                    canMoveDown={index < rows.length - 1}
                    busy={section.saving}
                    onMove={(direction) => {
                      section.move(row.id, direction);
                    }}
                  />
                  <Button
                    variant="icon"
                    size="sm"
                    aria-label={`Remove ${row.name}`}
                    data-remove=""
                    disabled={section.saving}
                    onClick={() => {
                      removed(index);
                      section.remove(row.id);
                    }}
                  >
                    <X size={18} aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="cnt-featured__add">
        <Button
          ref={addButton}
          variant="glass"
          disabled={rows.length >= FEATURED_MAX || section.saving}
          onClick={() => {
            setPicking(true);
          }}
        >
          <Plus size={18} aria-hidden="true" />
          Add stones
        </Button>
        <span className="tax-muted" role="status">
          {rows.length} of {FEATURED_MAX} featured
          {rows.length >= FEATURED_MAX ? ' — the limit is reached' : ''}
        </span>
      </div>

      <SaveError message={section.error} />
      <PanelFooter
        dirty={section.dirty}
        saving={section.saving}
        saveLabel="Save featured stones"
        onSave={() => {
          void section.save();
        }}
        onDiscard={section.discard}
      />

      <FeaturedPicker
        open={picking}
        onOpenChange={setPicking}
        featuredIds={featuredIds}
        slots={FEATURED_MAX - rows.length}
        onAdd={section.add}
      />
    </Panel>
  );
}
