// What the app hands the widgets: plain, already-translated values only.

export type PrayerWidgetProps = {
  /** "Next prayer", in the app's language. */
  title: string;
  /** The prayer's name. */
  name: string;
  /** Its time, formatted for the place. */
  time: string;
  /** Its instant (ms since 1970), for the live countdown; 0 when no place is set. */
  at: number;
  place: string;
  /** Shown when there is no place yet. */
  empty: string;
};

export type KhatmaWidgetProps = {
  title: string;
  /** The main line: today's portion, or the next page. */
  line: string;
  sub: string;
  /** Today's portion read, 0 to 1; null without a plan. */
  progress: number | null;
  /** The page a tap opens; null opens the Quran tab. */
  page: number | null;
};
