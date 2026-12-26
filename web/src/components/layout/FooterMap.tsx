import { MapFrame } from '@/components/map/MapFrame';
import { httpsOnly } from '@/lib/site/safe-url';
import { usePublicSettings } from '@/lib/site/public-settings';

/**
 * The map under the footer's tagline, as its own chunk (`Footer` loads it with `whenNeeded` and swaps it in for
 * the box the pre-rendered page holds — a frame with a plain address-search link, no `<iframe>`): this code,
 * Lucide's pin and the exact-pin parser arrive after the first seconds of the load, not within them.
 */
export default function FooterMap() {
  const { mapEmbedUrl, address } = usePublicSettings();
  return <MapFrame variant="footer" embedUrl={httpsOnly(mapEmbedUrl)} address={address} />;
}
