import { APPLICATION_SLUGS } from '@/content/applications';
import type { ApplicationSlug } from '@/content/applications';

/** The `count` applications that follow `slug` in the list, wrapping around: a stable, varied "more like this". */
export function relatedApplications(slug: ApplicationSlug, count = 3): ApplicationSlug[] {
  const start = APPLICATION_SLUGS.indexOf(slug);
  const total = APPLICATION_SLUGS.length;
  const related: ApplicationSlug[] = [];
  for (let step = 1; step <= Math.min(count, total - 1); step += 1) {
    const next = APPLICATION_SLUGS[(start + step) % total];
    if (next) related.push(next);
  }
  return related;
}
