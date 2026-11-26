"use client";

import React, { useState, useEffect } from "react";
import { MapPin, Clock } from "@phosphor-icons/react/dist/ssr";

export default function LiveShopStatus() {
  const [isOpenNow, setIsOpenNow] = useState(false);
  const [timeString, setTimeString] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, "0");
      setTimeString(`${hours}:${minutes}`);
      setIsOpenNow(hours >= 19 && hours <= 23);
    };

    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!mounted) {
    return (
      <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 text-paper text-[11px] font-semibold">
        <Clock weight="duotone" className="w-3.5 h-3.5 text-[#EC9D38]" />
        <span>Mở cửa hàng ngày • 19:00 – 24:00</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 text-xs font-semibold">
      <div
        className={`inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border ${
          isOpenNow
            ? "bg-[#2C6779]/35 border-[#2C6779] text-white"
            : "bg-white/10 border-white/15 text-paper"
        }`}
      >
        <span
          className={`inline-block rounded-full h-2 w-2 ${
            isOpenNow ? "bg-emerald-400" : "bg-[#EC9D38]"
          }`}
          aria-hidden="true"
        />
        <span className="text-[11px] font-bold uppercase tracking-wide">
          {isOpenNow
            ? "Đang mở cửa đón khách • 19:00 – 24:00"
            : "Đang ủ mẻ mới • Mở cửa 19:00 tối nay"}
        </span>
      </div>

      <div className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-paper/80 font-medium px-2.5 py-0.5 bg-white/5 rounded-full border border-white/10">
        <MapPin weight="duotone" className="w-3.5 h-3.5 text-[#EC9D38]" />
        <span>Đà Lạt {timeString}</span>
        <span className="text-[#EC9D38] font-bold">• Se lạnh</span>
      </div>
    </div>
  );
}
