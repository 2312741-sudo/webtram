"use client";

import React, { useEffect, useRef, useState } from "react";

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  direction?: "up" | "down" | "left" | "right" | "none";
  distance?: number;
  className?: string;
  scale?: boolean;
}

function getInitialTransform(
  direction: NonNullable<ScrollRevealProps["direction"]>,
  distance: number,
  scale: boolean
): string {
  const s = scale ? " scale(0.98)" : "";
  switch (direction) {
    case "up":
      return `translate3d(0, ${distance}px, 0)${s}`;
    case "down":
      return `translate3d(0, -${distance}px, 0)${s}`;
    case "left":
      return `translate3d(${distance}px, 0, 0)${s}`;
    case "right":
      return `translate3d(-${distance}px, 0, 0)${s}`;
    default:
      return `translate3d(0, 0, 0)${s}`;
  }
}

export default function ScrollReveal({
  children,
  delay = 0,
  duration = 0.42,
  direction = "up",
  distance = 18,
  className = "",
  scale = false,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        !("IntersectionObserver" in window))
    ) {
      setVisible(true);
      setSettled(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "0px 0px -28px 0px", threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || settled) return;
    const ms = Math.round((duration + delay) * 1000) + 60;
    const t = setTimeout(() => setSettled(true), ms);
    return () => clearTimeout(t);
  }, [visible, settled, duration, delay]);

  const style: React.CSSProperties | undefined = settled
    ? undefined
    : ({
        "--sr-dur": `${Math.round(duration * 1000)}ms`,
        "--sr-delay": `${Math.round(delay * 1000)}ms`,
        transform: visible
          ? "translate3d(0, 0, 0) scale(1)"
          : getInitialTransform(direction, distance, scale),
      } as React.CSSProperties);

  return (
    <div
      ref={ref}
      style={style}
      className={`${settled ? "" : visible ? "sr-visible" : "sr-hidden"} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
