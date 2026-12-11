import React from "react";

interface TramRibbonProps {
  height?: string;
  withTopRule?: boolean;
  rounded?: boolean;
  shimmer?: boolean;
  className?: string;
}

/** Trạm's signature 3-color diagonal stripe motif sampled from the street signboard (#2C6779, #EC9D38, #A1373B). */
export default function TramRibbon({
  height = "h-1.5",
  withTopRule = false,
  rounded = false,
  shimmer = false,
  className = "",
}: TramRibbonProps) {
  return (
    <div
      className={`relative w-full overflow-hidden ${rounded ? "rounded-full" : ""} ${className}`}
      aria-hidden="true"
    >
      {withTopRule && <div className="h-[1.5px] w-full bg-white/90" />}
      <div className={`relative flex w-full ${height}`}>
        <div className="h-full flex-1 bg-[#2C6779]" />
        <div
          className="h-full flex-[1.08] bg-[#EC9D38] -ml-2 pl-2 border-l-[3px] border-[#181C1F]"
          style={{ clipPath: "polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)" }}
        />
        <div
          className="h-full flex-1 bg-[#A1373B] -ml-2 border-l-[3px] border-[#181C1F]"
          style={{ clipPath: "polygon(6px 0, 100% 0, 100% 100%, 0 100%)" }}
        />
      </div>
      {shimmer && <div className="ribbon-glint pointer-events-none absolute inset-0" />}
    </div>
  );
}
