import { createContext, useContext } from "react";

/**
 * What page templates may ask of the app shell. The web app provides it (apps/web/src/app/Shell.tsx); without a
 * provider (tests, the gallery) the defaults below apply.
 */
export interface AppChrome {
  /**
   * Hides the tab bar, the header and the rail while a session screen (an exercise round, a role-play, a review)
   * is mounted. Returns the function that shows them again.
   */
  enterSession: () => () => void;
  /**
   * Goes back the way the platform expects: to the previous in-app screen when there is one, otherwise (a deep link,
   * a reload) to `fallbackHref`, replacing the current entry so the back stack stays short.
   */
  goBack: (fallbackHref: string) => void;
}

const defaultChrome: AppChrome = {
  enterSession: () => () => {},
  goBack: () => {
    if (typeof window !== "undefined") window.history.back();
  },
};

export const AppChromeContext = createContext<AppChrome>(defaultChrome);

export function useAppChrome(): AppChrome {
  return useContext(AppChromeContext);
}
