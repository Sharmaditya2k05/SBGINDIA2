export interface NotFoundCopy {
  /** Under the title: friendly, never blaming the visitor. */
  line: string;
  seoDescription: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchSubmit: string;
  /** Accessible name of the row of links. */
  linksLabel: string;
}

export const content = {
  line: 'We cannot find this page. It may have moved. Search for a granite stone, or use one of the links below.',
  seoDescription:
    'Page not found. See granite slabs, tiles, countertops and landscape stone from Shree Balaji Granites.',
  searchLabel: 'Search our stones',
  searchPlaceholder: 'Try a stone name or colour, like black',
  searchSubmit: 'Search',
  linksLabel: 'Useful links',
} satisfies NotFoundCopy;
