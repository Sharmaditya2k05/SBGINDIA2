import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import type { DragEvent } from 'react';
import type { AdminGalleryItem } from '@sbg/shared/schemas';
import { Picture } from '@/components/media';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Switch } from '@/components/ui/Switch';
import { CAPTION_MAX } from './gallery-limits';
import { assetToImage } from '../media/asset-image';
import { savedLine } from './saved-line';

export interface GalleryTileProps {
  item: AdminGalleryItem;
  /** 1-based place among all photos, and how many there are (for the names of the move buttons). */
  position: number;
  count: number;
  /** The switch, the caption: send what changed. Reject to keep the old value on screen. */
  onChange: (patch: { caption?: string | null; isPublished?: boolean }) => Promise<unknown>;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
  /** Drag and drop (a bonus: the arrows always work). */
  drag: {
    dragging: boolean;
    over: boolean;
    onStart: (event: DragEvent<HTMLElement>) => void;
    onOver: (event: DragEvent<HTMLElement>) => void;
    onDrop: (event: DragEvent<HTMLElement>) => void;
    onEnd: () => void;
  };
}

/** One photo: the picture, the "Show on website" switch, the caption, move earlier / later, delete. */
export function GalleryTile({
  item,
  position,
  count,
  onChange,
  onMove,
  onDelete,
  drag,
}: GalleryTileProps) {
  const name = item.caption ?? item.asset.filename;
  const switchId = useId();
  const [caption, setCaption] = useState(item.caption ?? '');
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved'>('idle');

  const save = async (patch: Parameters<GalleryTileProps['onChange']>[0]): Promise<void> => {
    setSaving('saving');
    try {
      await onChange(patch);
      setSaving('saved');
    } catch {
      setSaving('idle');
    }
  };

  const commit = (value: string): void => {
    if (value.trim() === (item.caption ?? '')) return;
    void save({ caption: value.trim() === '' ? null : value.trim() });
  };

  return (
    <li
      className="adm-gallery-tile"
      data-hidden={!item.isPublished || undefined}
      data-dragging={drag.dragging || undefined}
      data-over={drag.over || undefined}
      onDragOver={drag.onOver}
      onDrop={drag.onDrop}
    >
      <div className="adm-gallery-tile__frame">
        <Picture
          className="adm-gallery-tile__img"
          style={{ aspectRatio: '4 / 3' }}
          alt=""
          sizes="(min-width: 1024px) 18rem, (min-width: 600px) 40vw, 90vw"
          image={assetToImage(item.asset)}
        />
        {!item.isPublished ? (
          <span className="adm-gallery-tile__hidden">
            <EyeOff size={14} aria-hidden="true" /> Hidden
          </span>
        ) : null}
        <span
          className="adm-gallery-tile__grip"
          draggable
          aria-hidden="true"
          title="Drag to move"
          onDragStart={drag.onStart}
          onDragEnd={drag.onEnd}
        >
          <GripVertical size={18} />
        </span>
      </div>

      <p className="adm-gallery-tile__saved">{savedLine(item.compression)}</p>

      <div className="adm-gallery-tile__switch">
        <Label htmlFor={switchId}>
          {item.isPublished ? (
            <Eye size={16} aria-hidden="true" />
          ) : (
            <EyeOff size={16} aria-hidden="true" />
          )}{' '}
          Show on website
        </Label>
        <Switch
          id={switchId}
          checked={item.isPublished}
          aria-label={`Show photo ${String(position)} on the website`}
          onCheckedChange={(checked) => {
            void save({ isPublished: checked });
          }}
        />
      </div>

      <div className="adm-gallery-tile__field">
        <Label htmlFor={`${switchId}-caption`}>Caption</Label>
        <Input
          id={`${switchId}-caption`}
          value={caption}
          maxLength={CAPTION_MAX}
          placeholder="For example: Black Markino kitchen top"
          onChange={(event) => {
            setCaption(event.target.value);
            setSaving('idle');
          }}
          onBlur={(event) => {
            commit(event.target.value);
          }}
        />
      </div>
      <p className="adm-gallery-tile__status" role="status" aria-live="polite">
        {saving === 'saving' ? 'Saving…' : saving === 'saved' ? 'Saved' : ''}
      </p>

      <div className="adm-gallery-tile__actions">
        <Button
          variant="glass"
          size="sm"
          disabled={position === 1}
          aria-label={`Move ${name} earlier`}
          onClick={() => {
            onMove(-1);
          }}
        >
          <ArrowUp size={16} aria-hidden="true" />
          Earlier
        </Button>
        <Button
          variant="glass"
          size="sm"
          disabled={position === count}
          aria-label={`Move ${name} later`}
          onClick={() => {
            onMove(1);
          }}
        >
          <ArrowDown size={16} aria-hidden="true" />
          Later
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="adm-gallery-tile__delete"
          aria-label={`Delete ${name}`}
          onClick={onDelete}
        >
          <Trash2 size={16} aria-hidden="true" />
          Delete
        </Button>
      </div>
    </li>
  );
}
