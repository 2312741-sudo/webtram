"use client";

import React from "react";
import {
  Leaf,
  Drop,
  Cookie,
  Moped,
  QrCode,
  OrangeSlice,
  ChatsCircle,
  Heart,
} from "@phosphor-icons/react/dist/ssr";
import TramRibbon from "./TramRibbon";

export default function MarqueeBanner() {
  const items = [
    { text: "TRÀ OLONG ĐÀ LẠT TỰ NHIÊN", Icon: Leaf, color: "#EC9D38" },
    { text: "SỮA ĐẬU NÀNH HẠT NGUYÊN CHẤT", Icon: Drop, color: "#2C6779" },
    { text: "BÁNH LĂN & TART NƯỚNG NÓNG HỔI", Icon: Cookie, color: "#A1373B" },
    { text: "GIAO HÀNG TẬN NƠI ĐÀ LẠT", Icon: Moped, color: "#EC9D38" },
    { text: "THANH TOÁN VIETQR TỰ ĐỘNG", Icon: QrCode, color: "#2C6779" },
    { text: "100% NGUYÊN LIỆU TƯƠI SẠCH", Icon: OrangeSlice, color: "#EC9D38" },
    { text: "ĐẶT QUA ZALO & MESSENGER", Icon: ChatsCircle, color: "#2C6779" },
    { text: "LUÔN TƯƠI NGON VÌ SỨC KHỎE", Icon: Heart, color: "#A1373B" },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 select-none">
      <div className="relative rounded-full glass-mist border border-ink/[0.07] soft-shadow-warm overflow-hidden">
        <div className="marquee-wrap overflow-hidden py-3">
          <div className="flex w-max animate-marquee space-x-8">
            {[...items, ...items].map((item, idx) => {
              const Icon = item.Icon;
              return (
                <div key={idx} className="flex items-center space-x-8">
                  <span className="inline-flex items-center gap-2 font-serif font-semibold text-xs sm:text-sm tracking-wider uppercase whitespace-nowrap text-ink">
                    <Icon weight="duotone" className="w-4 h-4 shrink-0" style={{ color: item.color }} />
                    <span>{item.text}</span>
                  </span>
                  <span className="flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EC9D38]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2C6779]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A1373B]" />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
