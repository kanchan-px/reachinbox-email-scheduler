import { useEffect } from "react";

/** Runs `load` now and then every few seconds. `load` must be memoised. */
export const usePolling = (load: () => void, intervalMs = 5000) => {
  useEffect(() => {
    load();
    const timer = setInterval(load, intervalMs);
    return () => clearInterval(timer);
  }, [load, intervalMs]);
};
