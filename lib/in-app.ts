"use client";

import { useSyncExternalStore } from "react";

/**
 * The Android shell sets `applicationNameForUserAgent: 'GlobalFXApp/1.0'`, so
 * every request from inside the webview carries this marker. The admin panel is
 * web-only, and this is how the site knows not to send the app there.
 */
export const IN_APP_UA_MARKER = "GlobalFXApp";

export function isInAppWebView(): boolean {
  if (typeof navigator === "undefined") return false;
  return navigator.userAgent.includes(IN_APP_UA_MARKER);
}

const subscribe = () => () => {};

/**
 * Same check as a hook. The server snapshot is always false so the markup
 * matches on hydration; the real value lands on the client's first render.
 */
export function useIsInAppWebView(): boolean {
  return useSyncExternalStore(subscribe, isInAppWebView, () => false);
}
