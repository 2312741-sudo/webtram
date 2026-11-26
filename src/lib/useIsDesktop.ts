"use client";

import { useState, useEffect } from "react";

/**
 * SSR-safe hook returning true only on desktop (>= 1024px).
 * Initializes false so mobile devices never mount desktop scroll hooks.
 */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isDesktop;
}
