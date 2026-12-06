import * as React from "react";

const noop = () => () => {};

/** True once running in the browser: for anything the server cannot know (the visitor's clock, their theme). */
export function useIsClient(): boolean {
  return React.useSyncExternalStore(noop, () => true, () => false);
}

/** Whether a media query matches, kept in step with the window; false on the server. */
export function useMedia(query: string): boolean {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [query]
  );
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
