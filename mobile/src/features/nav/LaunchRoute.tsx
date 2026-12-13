// Opens one screen at launch when a path was left in the settings store under
// LAUNCH_ROUTE_KEY, then forgets it. Used to take the store screenshots on a
// simulator (scripts/store-shots/capture.sh): opening tazkeer:// links from
// outside makes iOS ask "Open in Tazkeer?" every time. Only something with
// access to the app's own files can set the key, and it is used once.
import { router, type Href } from "expo-router";
import { useEffect } from "react";
import { readText, removeText } from "@/lib/kv";

export const LAUNCH_ROUTE_KEY = "tazkeer.launchRoute";

export function LaunchRoute() {
  useEffect(() => {
    const path = readText(LAUNCH_ROUTE_KEY);
    if (!path) return;
    removeText(LAUNCH_ROUTE_KEY);
    if (!path.startsWith("/") || path === "/") return;
    // After the first frame, when the navigator is mounted.
    const id = setTimeout(() => router.push(path as Href), 0);
    return () => clearTimeout(id);
  }, []);
  return null;
}
