import React from "react";

export type BrandIconName = "messenger" | "facebook" | "zalo" | "google-maps";

interface BrandIconProps {
  name: BrandIconName;
  className?: string;
}

/** Renders an authentic local full-color brand SVG mark from /public/icons. */
export default function BrandIcon({ name, className = "w-5 h-5" }: BrandIconProps) {
  return (
    <img
      src={`/icons/${name}.svg`}
      alt=""
      aria-hidden="true"
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
}
