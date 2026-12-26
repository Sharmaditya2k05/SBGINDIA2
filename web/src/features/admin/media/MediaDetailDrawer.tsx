import { ExternalLink, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { AdminMediaAsset } from '@sbg/shared/schemas';
import { Picture } from '@/components/media';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer } from '@/components/ui/Drawer';
import { Modal } from '@/components/ui/Modal';
import { formatBytes } from '@/lib/admin/media/format';
import { useDeleteMedia } from '@/lib/admin/media/hooks';
import { usageFromConflict } from '@/lib/admin/products/errors';
import { useFormatters } from '@/lib/i18n';
import { toastSuccess } from '@/lib/toast';
import { assetToImage } from './asset-image';
import { AssetUsageList } from './AssetUsageList';
import { isInUse, usageSentence } from './media-filters';

export interface MediaDetailDrawerProps {
  asset: AdminMediaAsset | null;
  onClose: () => void;
}

/** The biggest browser-friendly derivative, for "open full size". */
function fullSizeUrl(asset: AdminMediaAsset): string | null {
  const ranked = [...asset.sources].sort((a, b) => b.w - a.w);
  return (
    ranked.find((source) => source.format === 'jpeg')?.url ??
    ranked.find((source) => source.format === 'webp')?.url ??
    ranked[0]?.url ??
    null
  );
}

/**
 * One image's details in a side sheet: a preview, its file facts, where it is used (with an on-request
 * lookup of *which* products), and Delete. Deleting an image that is in use is explained, not just
 * refused: it names what uses it and how to let go of it first.
 */
export function MediaDetailDrawer({ asset, onClose }: MediaDetailDrawerProps) {
  const { formatDate } = useFormatters();
  const remove = useDeleteMedia();
  const [lookup, setLookup] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [blocked, setBlocked] = useState<{ products: number; categories: number } | null>(null);

  const full = asset ? fullSizeUrl(asset) : null;
  const inUse = asset ? isInUse(asset.usage) : false;

  return (
    <>
      <Drawer
        open={asset !== null}
        onOpenChange={(open) => {
          if (!open) {
            setLookup(false);
            onClose();
          }
        }}
        side="end"
        title="Image details"
        footer={
          asset ? (
            <Button
              variant="glass"
              className="btn--danger"
              onClick={() => {
                if (inUse) setBlocked(asset.usage);
                else setConfirming(true);
              }}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete image
            </Button>
          ) : undefined
        }
      >
        {asset ? (
          <div className="adm-detail">
            <Picture
              className="adm-detail__preview"
              sizes="(min-width: 600px) 24rem, 90vw"
              alt={asset.filename}
              image={assetToImage(asset)}
            />
            <dl className="adm-meta">
              <div>
                <dt>File name</dt>
                <dd className="adm-meta__wrap">{asset.filename}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>
                  {asset.width} × {asset.height} px · {formatBytes(asset.bytes)}
                </dd>
              </div>
              <div>
                <dt>Type</dt>
                <dd>{asset.mimeType}</dd>
              </div>
              {asset.dominantColor ? (
                <div>
                  <dt>Main colour</dt>
                  <dd>
                    <span
                      className="adm-swatch"
                      style={{ backgroundColor: asset.dominantColor }}
                      aria-hidden="true"
                    />{' '}
                    {asset.dominantColor}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>Uploaded</dt>
                <dd>
                  {formatDate(asset.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
                  {asset.createdBy ? ` by ${asset.createdBy.name}` : ''}
                </dd>
              </div>
            </dl>

            <section className="adm-detail__section" aria-labelledby="media-usage-heading">
              <h3 id="media-usage-heading" className="adm-detail__heading">
                Where it is used
              </h3>
              {inUse ? (
                <>
                  <p>Used in {usageSentence(asset.usage)}.</p>
                  {asset.usage.products > 0 && !lookup ? (
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => {
                        setLookup(true);
                      }}
                    >
                      Show which products
                    </Button>
                  ) : null}
                  <AssetUsageList
                    assetId={asset.id}
                    expected={asset.usage.products}
                    enabled={lookup}
                  />
                </>
              ) : (
                <p>Not used by any product or category — safe to delete.</p>
              )}
            </section>

            {full ? (
              <a className="adm-link" href={full} target="_blank" rel="noopener noreferrer">
                Open full size <ExternalLink size={14} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={confirming && asset !== null}
        onOpenChange={setConfirming}
        tone="danger"
        title={asset ? `Delete ${asset.filename}?` : ''}
        description="The image and all its sizes are removed from the library for good. This cannot be undone."
        confirmLabel="Delete image"
        onConfirm={async () => {
          if (!asset) return;
          try {
            await remove.mutateAsync(asset.id);
          } catch (error) {
            // It became used since the list was loaded: explain it instead of a bare error.
            const usage = usageFromConflict(error);
            if (usage) {
              setBlocked(usage);
              return;
            }
            throw error;
          }
          toastSuccess(`${asset.filename} deleted`);
          setLookup(false);
          onClose();
        }}
      />

      <Modal
        open={blocked !== null && asset !== null}
        onOpenChange={(open) => {
          if (!open) setBlocked(null);
        }}
        title="This image is in use"
        description={
          blocked
            ? `It is used in ${usageSentence(blocked)}, so it cannot be deleted. Take it out of each one first, then delete it.`
            : undefined
        }
        footer={
          <Button
            onClick={() => {
              setBlocked(null);
            }}
          >
            Got it
          </Button>
        }
      >
        {asset && blocked ? (
          <>
            <AssetUsageList assetId={asset.id} expected={blocked.products} enabled />
            {blocked.categories > 0 ? (
              <p className="adm-usage__note">
                {blocked.categories === 1
                  ? 'A category uses'
                  : `${String(blocked.categories)} categories use`}{' '}
                it as the category picture — change that on the Categories page.
              </p>
            ) : null}
            {blocked.products > 0 ? (
              <p className="adm-usage__note">
                In a product, open the <strong>Images</strong> tab and remove it from the gallery.
              </p>
            ) : null}
          </>
        ) : null}
      </Modal>
    </>
  );
}
