"use client";

import React, { useEffect, useRef } from "react";

/** Desktop-only lightweight passive scroll progress bar using direct GPU scale3d. */
export default function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.innerWidth < 768 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scale3d(${progress}, 1, 1)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={barRef}
      style={{
        transform: "scale3d(0, 1, 1)",
        background: "linear-gradient(90deg, #2C6779 0%, #EC9D38 50%, #A1373B 100%)",
      }}
      className="hidden md:block fixed top-0 left-0 right-0 h-[3px] z-50 origin-left will-change-transform pointer-events-none"
      aria-hidden="true"
    />
  );
}
