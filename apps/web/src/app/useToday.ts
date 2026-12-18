import { clockAt } from "@dt/engine/light";
import { useEffect, useState } from "react";

// The app can stay open across local midnight, including in a suspended mobile tab.
export function useToday() {
  const [, setDay] = useState(() => new Date().toDateString());
  useEffect(() => {
    const refresh = () => setDay(new Date().toDateString());
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return clockAt(Date.now());
}
