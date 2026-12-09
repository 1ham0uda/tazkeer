export * from "@tazkeer/core/location/gps";

/** True only when the browser already allows location: an automatic check must never ask. */
export async function locationAlreadyAllowed(): Promise<boolean> {
  try {
    if (!("geolocation" in navigator) || !navigator.permissions?.query) return false;
    return (await navigator.permissions.query({ name: "geolocation" })).state === "granted";
  } catch {
    return false;
  }
}
