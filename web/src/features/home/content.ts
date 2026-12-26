/**
 * Everything the home page says under the hero. `{…}` are filled in at runtime. Only what the owner has given or the
 * catalogue shows is said about the firm; the rest is general knowledge about granite.
 */
export const content = {
  colours: {
    title: 'Pick the colour you love.',
    lead: 'Deep black, fiery red, soft white, rose pink and more.',
    tablist: 'Colour families',
    all: 'All colours',
    randomLabel: 'Stones picked for you',
    viewEverything: 'See all stones',
    viewAll: 'See all {colour} granite',
    stonesLabel: '{colour} stones',
    loading: 'Loading stones…',
    emptyTitle: 'No {colour} stones yet.',
    emptyBody: 'See the other stones.',
    browse: 'See all stones',
    errorTitle: 'We could not load these stones.',
    errorBody: 'Check your connection and try again.',
  },
  uses: {
    title: 'One stone. Every space.',
    lead: 'Kitchens, floors, stairs, walls and gardens. Pick a space to see how granite works there.',
  },
  finishes: {
    title: 'The finish is our craft.',
    lead: 'The same granite can shine like a mirror or grip like rock. Choose how yours looks and feels.',
    items: [
      { name: 'Polished', text: 'A mirror shine. Deep, rich colour.' },
      { name: 'Honed', text: 'Smooth and matte. No shine.' },
      { name: 'Flamed', text: 'Rough, for a safe grip outside.' },
      { name: 'Leathered', text: 'Soft and slightly wavy to touch.' },
      { name: 'Brushed', text: 'A gentle, worn-in look.' },
    ],
  },
  visualizer: {
    title: 'See it before you choose it.',
    lead: 'Try any of our stones on a kitchen top, floor, wall or staircase. Slide to compare.',
    cta: 'Open the visualizer',
    compare: {
      label: 'Compare the plain surface with the stone',
      plain: 'Plain',
      stone: 'Stone',
      hint: 'Drag the handle, or press the left and right arrow keys',
      valueText: 'The stone covers {percent}% of the picture',
    },
  },
  cta: {
    title: 'Got a plan? We have the granite.',
    lead: 'Tell us your space and size. We will help you choose, show you samples and give you a price.',
  },
} as const;
