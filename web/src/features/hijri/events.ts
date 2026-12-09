import { upcomingEvents as coreUpcoming } from "@tazkeer/core/hijri/events";
import { getHijriOffset } from "./hijri";

export { EVENTS, type EventKey, type Upcoming } from "@tazkeer/core/hijri/events";

/** Upcoming seasonal dates with this reader's Hijri adjustment. */
export const upcomingEvents = (today: number) => coreUpcoming(today, getHijriOffset());
