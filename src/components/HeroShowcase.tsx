"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Plus,
  Check,
  ArrowRight,
  Flame,
} from "@phosphor-icons/react/dist/ssr";
import { useCartStore } from "@/store/useCartStore";
import { formatVND, getOptimizedImageSrc } from "@/lib/utils";
import TramRibbon from "./TramRibbon";

interface StationHeroItem {
  id: string;
  stationName: string;
  signTitle: string;
  badge: string;
  productName: string;
  subCategory: string;
  price: number;
  image: string;
  desc: string;
  brandBg: string;
  brandText: string;
  accentText: string;
  floatClass: string;
}

/** Ordered strictly Trạm Chanh -> Trạm Sữa -> Trạm Bánh with Mẫu A organic arch presentation. */
const HERO_STATIONS: StationHeroItem[] = [
  {
    id: "hero-chanh",
    stationName: "Trạm Chanh",
    signTitle: "Trà Chanh Tươi",
    badge: "Bán Chạy Nhất",
    productName: "Trà Olong Chanh Tươi",
    subCategory: "Trà Olong Trái Cây",
    price: 20000,
    image: "/images/products/trachanh.png",
    desc: "Trà ô long thượng hạng ủ lạnh cùng chanh tươi mọng nước, vị chua ngọt thanh mát sảng khoái.",
    brandBg: "#EC9D38",
    brandText: "#181C1F",
    accentText: "#9A6112",
    floatClass: "float-slow",
  },
  {
    id: "hero-sua",
    stationName: "Trạm Sữa",
    signTitle: "Sữa Đậu Nành",
    badge: "Bổ Dưỡng Sáng Mịn",
    productName: "Sữa Bò Tươi Đậu Nành Hạt Điều",
    subCategory: "Sữa Hạt Tươi",
    price: 18000,
    image: "/images/products/suadaunanhhanhnhan.png",
    desc: "Sữa bò tươi Đà Lạt nấu chậm cùng đậu nành hữu cơ và hạt điều béo bùi, thơm ấm mỗi tối se lạnh.",
    brandBg: "#2C6779",
    brandText: "#FFFFFF",
    accentText: "#2C6779",
    floatClass: "float-delay-1",
  },
  {
    id: "hero-banh",
    stationName: "Trạm Bánh",
    signTitle: "Bánh Lăn Nướng",
    badge: "Thơm Giòn Ra Lò",
    productName: "Lăn Truyền Thống",
    subCategory: "Bánh Lăn Nướng",
    price: 20000,
    image: "/images/products/banhlanlon.png",
    desc: "Bánh lăn nướng vỏ giòn xốp thơm bùi mùi bơ sữa trứng, thưởng thức nóng hổi tại quầy hoặc giao tận nơi.",
    brandBg: "#A1373B",
    brandText: "#FFFFFF",
    accentText: "#A1373B",
    floatClass: "float-delay-2",
  },
];

export default function HeroShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [added, setAdded] = useState(false);
  const { addItem } = useCartStore();
  const prefersReduced = useReducedMotion();

  const current = HERO_STATIONS[activeIdx];

  const handleQuickAdd = () => {
    addItem(
      {
        id: current.id,
        name: current.productName,
        price: current.price,
        image: current.image,
        subCategory: current.subCategory,
        categoryName: current.stationName,
      },
      1,
      false
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className="relative mx-auto max-w-xl w-full space-y-5">
      {/* Mẫu A Organic Arch-Topped Floating 3-Station Gallery */}
      <div
        className="grid grid-cols-3 gap-3 sm:gap-4 items-end pt-4"
        role="tablist"
        aria-label="Chọn Trạm đặc trưng"
      >
        {HERO_STATIONS.map((station, idx) => {
          const isActive = idx === activeIdx;
          const isCenterElevated = idx === 1;
          return (
            <button
              key={station.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveIdx(idx);
                setAdded(false);
              }}
              className={`group text-left rounded-t-full rounded-b-[28px] bg-paper-card p-1.5 sm:p-2 border transition-all duration-300 ${
                station.floatClass
              } ${isCenterElevated ? "-translate-y-3 sm:-translate-y-4" : ""} ${
                isActive
                  ? "soft-shadow-elevated border-ink/20 ring-2"
                  : "soft-shadow-warm border-ink/[0.07] opacity-90 hover:opacity-100"
              }`}
              style={
                isActive
                  ? ({ "--tw-ring-color": station.brandBg } as React.CSSProperties)
                  : undefined
              }
            >
              <div className="aspect-[3/4] overflow-hidden rounded-t-full rounded-b-[22px] bg-paper">
                <img
                  src={getOptimizedImageSrc(station.image)}
                  alt={station.productName}
                  width={360}
                  height={480}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
              <div className="px-1 pt-2.5 pb-1.5 text-center">
                <span
                  className="block text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: station.accentText }}
                >
                  {station.stationName}
                </span>
                <span className="mt-0.5 block truncate font-serif text-xs sm:text-sm font-semibold text-ink">
                  {station.signTitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Floating Frosted-Mist Spotlight Pill Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="glass-mist rounded-[28px] overflow-hidden"
        >
          <TramRibbon height="h-1" shimmer />
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
                  style={{ backgroundColor: current.brandBg, color: current.brandText }}
                >
                  <Flame weight="fill" className="w-3 h-3" />
                  <span>{current.badge}</span>
                </span>
                <span className="text-xs font-medium text-ink/60">
                  {current.subCategory}
                </span>
              </div>
              <span className="font-serif text-lg font-semibold text-ink">
                {formatVND(current.price)}
              </span>
            </div>

            <div>
              <h3 className="font-serif text-lg sm:text-xl font-semibold text-ink leading-snug">
                {current.productName}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-ink/70 leading-relaxed">
                {current.desc}
              </p>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleQuickAdd}
                className="btn-tactile sheen-surface flex-1 py-2.5 px-5 rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 soft-shadow-warm"
                style={{
                  backgroundColor: added ? "#2C6779" : current.brandBg,
                  color: added ? "#FFFFFF" : current.brandText,
                }}
              >
                {added ? (
                  <>
                    <Check weight="bold" className="w-4 h-4" />
                    <span>Đã thêm vào giỏ</span>
                  </>
                ) : (
                  <>
                    <Plus weight="bold" className="w-4 h-4" />
                    <span>Thêm món ({formatVND(current.price)})</span>
                  </>
                )}
              </button>

              <Link
                href={`/menu?category=${encodeURIComponent(current.stationName)}`}
                className="btn-tactile inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper-card text-ink border border-ink/[0.08] hover:bg-paper"
                title={`Xem toàn bộ menu ${current.stationName}`}
                aria-label={`Xem toàn bộ menu ${current.stationName}`}
              >
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
