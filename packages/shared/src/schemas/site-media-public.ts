import { z } from 'zod';

/** A picture ready for a `<picture>`: the `srcset` of each format and one file every browser can show. */
export const siteImageSchema = z.object({
  avif: z.string(),
  webp: z.string(),
  src: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  color: z.string().nullable(),
});
export type SiteImage = z.infer<typeof siteImageSchema>;

/** The files of a film: 1280 × 720, 640 × 360 and, for upright phones, 540 × 960. Silent, H.264. */
export const siteFilmSchema = z.object({
  large: z.string(),
  small: z.string(),
  portrait: z.string(),
});
export type SiteFilm = z.infer<typeof siteFilmSchema>;

/**
 * What was changed in one slot (D-395). A slot that is not listed shows the original.
 *   image   the picture to show instead (a logo: its WebP sizes), missing = the original picture
 *   film    the film to play, `false` = none, missing = the original one (only the home page has one)
 */
export const publicSiteMediaSchema = z.object({
  image: siteImageSchema.optional(),
  film: z.union([siteFilmSchema, z.literal(false)]).optional(),
  alt: z.string().optional(),
});
export type PublicSiteMedia = z.infer<typeof publicSiteMediaSchema>;
