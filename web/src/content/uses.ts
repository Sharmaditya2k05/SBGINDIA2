/** The five places granite is used: the same slugs the catalogue API uses for its `application` attribute. */
export const APPLICATION_SLUGS = [
  'kitchen',
  'flooring',
  'staircases',
  'cladding',
  'landscaping',
] as const;
export type ApplicationSlug = (typeof APPLICATION_SLUGS)[number];

export const isApplicationSlug = (value: string | undefined): value is ApplicationSlug =>
  value !== undefined && (APPLICATION_SLUGS as readonly string[]).includes(value);

/**
 * The words on the card of each place (home page, `/where-to-use`, "more places"). Apart from the guides themselves
 * (`content/applications`), which only their own pages load. `title` is also the `<h1>` of the guide.
 */
export const USES: Readonly<Record<ApplicationSlug, { title: string; summary: string }>> = {
  kitchen: {
    title: 'Granite kitchen countertops',
    summary: 'Takes heat, knocks and daily cooking.',
  },
  flooring: {
    title: 'Granite flooring',
    summary: 'Cool, hard floors that last.',
  },
  staircases: {
    title: 'Granite staircases',
    summary: 'Strong steps with a safe grip.',
  },
  cladding: {
    title: 'Granite wall cladding',
    summary: 'Walls that stand up to the weather.',
  },
  landscaping: {
    title: 'Granite for landscaping',
    summary: 'Paving and steps for sun and rain.',
  },
};
