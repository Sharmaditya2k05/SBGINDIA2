/**
 * The go-live confirmation (D-382). Until a Super Admin confirms, every public page carries a red "testing" strip; the
 * confirmation makes the website live for the public, removes the strip, and is saved as a record (who, when, which wording).
 *
 * The wording is kept here, once, so the dashboard shows exactly what the server stores. Change the text → change
 * `GO_LIVE_VERSION`; a confirmation made against an older version is refused so nobody accepts words they have not seen.
 */
export const GO_LIVE_VERSION = '2026-12-19';

export const GO_LIVE_STATEMENT =
  'I confirm that I have reviewed this website in full — its content, images, contact details, legal pages and every other page — and that I have found everything correct and complete. I understand that by submitting this confirmation the website will go live for the general public, and I approve its release on behalf of M/s Shree Balaji Granites.';

/**
 * Who answers for what the website shows (D-394): the second thing a Super Admin confirms, with a tick box of its own. It is
 * saved word for word with the confirmation, like the statement above.
 */
export const GO_LIVE_RESPONSIBILITY =
  'I confirm that the owner of this website and the Super Admin are solely responsible for everything available on this website, including all videos, images, text, prices, contact details, legal text and pages, whether added now or later. I confirm that we own this content or have permission to use it.';

/** Everything that is confirmed, as one text: what the server stores with each confirmation. */
export const GO_LIVE_FULL_TEXT = [GO_LIVE_STATEMENT, GO_LIVE_RESPONSIBILITY].join(
  String.fromCharCode(10, 10),
);

/** The label next to the tick box on the dashboard. */
export const GO_LIVE_CHECKBOX_LABEL =
  'I have checked the whole website and I confirm it is correct and ready to go live.';

/** The label of the second tick box (D-394). */
export const GO_LIVE_RESPONSIBILITY_LABEL =
  'The owner and the Super Admin are solely responsible for everything on this website.';
