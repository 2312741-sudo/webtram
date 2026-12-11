"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Leaf,
  SealCheck,
  Moped,
  Storefront,
} from "@phosphor-icons/react/dist/ssr";

import TramRibbon from "./TramRibbon";

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Hero headline entrance using word/line masks and staggered secondary sequence. */
export default function HeroEntrance() {
  const prefersReduced = useReducedMotion();

  const lines = [
    "Luôn tươi ngon",
    "vì sức khỏe",
    "của bạn.",
  ];

  const transition = (delay: number, duration = 0.62) =>
    prefersReduced
      ? { duration: 0 }
      : { duration, delay, ease: EASE_ENTER };

  return (
    <div className="space-y-6 text-center lg:text-left">
      {/* Eyebrow Pill with 3-color brand dots ordered Chanh -> Sữa -> Bánh */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition(0.02, 0.45)}
        className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-paper-card/90 border border-ink/[0.08] text-ink/85 text-xs font-semibold tracking-wide soft-shadow-warm"
      >
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[#EC9D38]" />
          <span className="w-2 h-2 rounded-full bg-[#2C6779]" />
          <span className="w-2 h-2 rounded-full bg-[#A1373B]" />
        </span>
        <Storefront weight="duotone" className="w-3.5 h-3.5 text-[#2C6779]" />
        <span>Trạm • Tươi mới mỗi tối 19:00 – 24:00</span>
      </motion.div>

      {/* Masked Line-by-Line Hero H1 */}
      <div className="space-y-4">
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-semibold text-ink leading-[1.08] tracking-[-0.025em]">
          {lines.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-1">
              <motion.span
                className={`block ${i === 1 ? "text-[#2C6779] italic" : ""}`}
                initial={prefersReduced ? false : { y: "105%" }}
                animate={{ y: "0%" }}
                transition={transition(0.06 + i * 0.08, 0.68)}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <TramRibbon
          height="h-1.5"
          rounded
          shimmer
          className="max-w-[168px] mx-auto lg:mx-0 opacity-95"
        />
      </div>

      {/* Lead Copy (Trạm Chanh -> Trạm Sữa -> Trạm Bánh) */}
      <motion.p
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition(0.28, 0.52)}
        className="text-base sm:text-lg text-ink/75 max-w-xl mx-auto lg:mx-0 leading-relaxed"
      >
        Mỗi tối từ 19:00 đến 24:00, những ly trà ô long trái cây thanh mát, mẻ sữa hạt hữu cơ nấu chậm và chiếc bánh lăn nướng vàng giòn tại{" "}
        <strong className="text-[#A1373B] font-semibold">Trạm</strong> luôn giữ trọn hương vị tự nhiên, không phụ gia bảo quản.
      </motion.p>

      {/* Primary + Secondary Soft Pill CTA Row */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition(0.35, 0.52)}
        className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1"
      >
        <Link
          href="/menu"
          className="btn-tactile sheen-surface w-full sm:w-auto px-7 py-3.5 bg-[#2C6779] hover:bg-[#1E4B59] text-paper-card font-semibold text-sm rounded-full soft-shadow-warm flex items-center justify-center gap-2.5 group"
        >
          <span>Khám phá thực đơn</span>
          <ArrowRight weight="bold" className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
        </Link>

        <Link
          href="/hours"
          className="btn-tactile w-full sm:w-auto px-6 py-3.5 bg-paper-card hover:bg-white text-ink font-semibold text-sm rounded-full border border-ink/[0.08] soft-shadow-warm text-center flex items-center justify-center gap-2"
        >
          <Clock weight="duotone" className="w-4 h-4 text-[#EC9D38]" />
          <span>Giờ mở cửa (19h – 24h)</span>
        </Link>
      </motion.div>

      {/* 3 Craft Guarantees */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition(0.42, 0.5)}
        className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-medium text-ink/70"
      >
        <div className="flex items-center gap-1.5">
          <Leaf weight="duotone" className="w-4 h-4 text-[#2C6779]" />
          <span>100% Nguyên liệu tươi</span>
        </div>
        <span className="text-ink/25" aria-hidden="true">•</span>
        <div className="flex items-center gap-1.5">
          <SealCheck weight="duotone" className="w-4 h-4 text-[#EC9D38]" />
          <span>Không phụ gia bảo quản</span>
        </div>
        <span className="text-ink/25" aria-hidden="true">•</span>
        <div className="flex items-center gap-1.5">
          <Moped weight="duotone" className="w-4 h-4 text-[#A1373B]" />
          <span>Giao nhanh nội thành Đà Lạt</span>
        </div>
      </motion.div>
    </div>
  );
}
