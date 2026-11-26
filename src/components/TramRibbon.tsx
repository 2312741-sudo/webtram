import React from "react";

interface TramRibbonProps {
  height?: string;
  withTopRule?: boolean;
  className?: string;
}

/** Trạm's signature 3-color diagonal stripe motif sampled from the street signboard (#2C6779, #EC9D38, #A1373B). */
export default function TramRibbon({
  height = "h-1.5",
  withTopRule = false,
  className = "",
}: TramRibbonProps) {
  return (
    <div className={`w-full overflow-hidden ${className}`} aria-hidden="true">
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
    </div>
  );
}
