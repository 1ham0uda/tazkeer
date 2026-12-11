/**
 * App store links. Empty until the app is published: the buttons then point to
 * the download section and carry a "soon" tag. Filling in a link here is the
 * only change needed; the tag disappears and the button opens the store.
 */
export const STORE_LINKS = {
  appStore: "",
  googlePlay: "",
} as const;

export type Store = keyof typeof STORE_LINKS;
