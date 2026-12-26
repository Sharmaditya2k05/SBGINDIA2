import { Check } from 'lucide-react';
import type { AdminMediaAsset } from '@sbg/shared/schemas';
import { Picture, StoneSkeleton } from '@/components/media';
import { List } from '@/components/ui/List';
import { formatBytes } from '@/lib/admin/media/format';
import { assetToImage, isProcessing } from './asset-image';
import { isInUse, usageSentence } from './media-filters';

export interface MediaSelection {
  selectedIds: ReadonlySet<string>;
  /** Cannot be picked (already attached), shown dimmed with a reason. */
  disabledIds?: ReadonlySet<string>;
  onToggle: (asset: AdminMediaAsset) => void;
}

export interface MediaGridProps {
  assets: readonly AdminMediaAsset[];
  /** Library mode: a click opens the details. */
  onOpen?: (asset: AdminMediaAsset) => void;
  /** Picker mode: a click ticks the image. */
  selection?: MediaSelection;
}

function MediaCard({
  asset,
  onOpen,
  selection,
}: {
  asset: AdminMediaAsset;
  onOpen: MediaGridProps['onOpen'];
  selection: MediaGridProps['selection'];
}) {
  const selected = selection?.selectedIds.has(asset.id) ?? false;
  const disabled = selection?.disabledIds?.has(asset.id) ?? false;
  const inUse = isInUse(asset.usage);
  return (
    <button
      type="button"
      className="adm-media-card"
      data-selected={selected || undefined}
      disabled={disabled}
      {...(selection ? { 'aria-pressed': selected } : {})}
      onClick={() => {
        if (selection) selection.onToggle(asset);
        else onOpen?.(asset);
      }}
    >
      <span className="adm-media-card__frame">
        {isProcessing(asset) ? (
          <StoneSkeleton tone="still" className="adm-media-card__img">
            Processing…
          </StoneSkeleton>
        ) : (
          <Picture
            className="adm-media-card__img"
            style={{ aspectRatio: '4 / 3' }}
            alt=""
            sizes="(min-width: 1024px) 14rem, (min-width: 600px) 30vw, 45vw"
            image={assetToImage(asset)}
          />
        )}
        {selected ? (
          <span className="adm-media-card__check" aria-hidden="true">
            <Check size={16} strokeWidth={3} />
          </span>
        ) : null}
      </span>
      <span className="adm-media-card__body">
        <span className="adm-media-card__name" title={asset.filename}>
          {asset.filename}
        </span>
        <span className="adm-media-card__meta">
          {asset.width} × {asset.height} · {formatBytes(asset.bytes)}
        </span>
        <span className="adm-media-card__use" data-in-use={inUse || undefined}>
          {disabled ? 'Already added' : inUse ? `Used in ${usageSentence(asset.usage)}` : 'Unused'}
        </span>
      </span>
    </button>
  );
}

/**
 * The library as a responsive grid of cards. In the library a card opens the image's details; in
 * the picker it ticks the image (`aria-pressed`). Names, sizes and where the image is used are text,
 * so nothing relies on the picture alone.
 */
export function MediaGrid({ assets, onOpen, selection }: MediaGridProps) {
  return (
    <List className="adm-media-grid">
      {assets.map((asset) => (
        <li key={asset.id}>
          <MediaCard asset={asset} onOpen={onOpen} selection={selection} />
        </li>
      ))}
    </List>
  );
}

/** Placeholder cards while the first page loads. */
export function MediaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="adm-media-grid" role="status" aria-label="Loading images">
      {Array.from({ length: count }, (_, index) => (
        <StoneSkeleton key={index} className="adm-media-card adm-media-card--skeleton" />
      ))}
    </div>
  );
}
