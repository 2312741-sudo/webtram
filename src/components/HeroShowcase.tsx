"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Drop,
  OrangeSlice,
  Cookie,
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
  buttonBg: string;
  buttonText: string;
  icon: "drop" | "orange" | "cookie";
}

/** Ordered top-to-bottom like Trạm's signature 3-box street signboard: Petrol Teal, Amber Gold, Crimson Red. */
const HERO_STATIONS: StationHeroItem[] = [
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
    buttonBg: "bg-[#2C6779] hover:bg-[#1E4B59]",
    buttonText: "text-white",
    icon: "drop",
  },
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
    buttonBg: "bg-[#EC9D38] hover:bg-[#D1821F]",
    buttonText: "text-[#181C1F]",
    icon: "orange",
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
    buttonBg: "bg-[#A1373B] hover:bg-[#7E2930]",
    buttonText: "text-white",
    icon: "cookie",
  },
];

function StationIcon({ icon, className }: { icon: StationHeroItem["icon"]; className?: string }) {
  if (icon === "drop") return <Drop weight="duotone" className={className} />;
  if (icon === "orange") return <OrangeSlice weight="duotone" className={className} />;
  return <Cookie weight="duotone" className={className} />;
}

export default function HeroShowcase() {
  const [activeIdx, setActiveIdx] = useState(1); // Default highlight Trà Chanh Tươi, switch smoothly to any 3-color box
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
    <div className="relative mx-auto max-w-md w-full space-y-3.5">
      {/* 3-Box Signboard Selector modeled on Trạm's actual 3-tier street sign */}
      <div
        className="bg-ink p-2 rounded-2xl border-2 border-ink shadow-[0_10px_28px_rgba(24,28,31,0.16)]"
        role="tablist"
        aria-label="Chọn Trạm đặc trưng"
      >
        <div className="grid grid-cols-3 gap-1.5">
          {HERO_STATIONS.map((station, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={station.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveIdx(idx);
                  setAdded(false);
                }}
                className="relative rounded-xl overflow-hidden text-left transition-transform duration-150 active:scale-[0.98]"
                style={{
                  backgroundColor: station.brandBg,
                  color: station.brandText,
                  opacity: isActive ? 1 : 0.72,
                }}
              >
                <div className="px-2.5 pt-2.5 pb-2 flex flex-col gap-1 min-h-[68px] justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <StationIcon icon={station.icon} className="w-4 h-4 shrink-0" />
                    {isActive && (
                      <motion.span
                        layoutId="hero-sign-active-dot"
                        className="w-2 h-2 rounded-full bg-white ring-2 ring-ink/30"
                        transition={{ duration: prefersReduced ? 0 : 0.25, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    )}
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-85 leading-none">
                      {station.stationName}
                    </div>
                    <div className="font-serif text-xs sm:text-[13px] font-semibold leading-tight mt-0.5 truncate">
                      {station.signTitle}
                    </div>
                  </div>
                </div>
                <TramRibbon height="h-[3px]" withTopRule />
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Showcase Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={prefersReduced ? false : { opacity: 0, y: 10, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: -8, scale: 0.985 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="bg-paper-card p-4 rounded-2xl border-2 border-ink shadow-[0_14px_34px_rgba(24,28,31,0.14)]"
        >
          {/* Product Image Frame */}
          <div className="overflow-hidden rounded-xl border border-ink/20 bg-paper aspect-[4/3] relative group">
            <motion.img
              key={current.image}
              initial={prefersReduced ? false : { scale: 1.04 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              src={getOptimizedImageSrc(current.image)}
              alt={current.productName}
              width={500}
              height={500}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-500 ease-out md:group-hover:scale-[1.03]"
            />

            <div className="absolute top-3 left-3">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-lg border border-ink/20 shadow-xs"
                style={{
                  backgroundColor: current.brandBg,
                  color: current.brandText,
                }}
              >
                <Flame weight="fill" className="w-3.5 h-3.5" />
                <span>{current.badge}</span>
              </span>
            </div>

            <div className="absolute bottom-3 left-3 bg-ink text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-sm">
              <span className="text-[#EC9D38] font-serif text-sm">
                {formatVND(current.price)}
              </span>
              <span className="text-white/35" aria-hidden="true">•</span>
              <span className="text-[11px] font-medium text-white/90">
                {current.subCategory}
              </span>
            </div>
          </div>

          {/* Info & Action Row */}
          <div className="mt-4 space-y-2">
            <div>
              <span
                className="text-[11px] font-bold uppercase tracking-wider block"
                style={{ color: current.brandBg === "#EC9D38" ? "#A66510" : current.brandBg }}
              >
                {current.stationName} • Tuyển Chọn
              </span>
              <h3 className="font-serif font-semibold text-ink text-xl sm:text-2xl leading-tight mt-0.5">
                {current.productName}
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">
              {current.desc}
            </p>

            <div className="pt-3 border-t border-ink/10 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleQuickAdd}
                className={`btn-tactile flex-1 py-3 px-4 rounded-xl border-2 border-ink font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_3px_0_#181C1F] ${
                  added
                    ? "bg-[#2C6779] text-white"
                    : `${current.buttonBg} ${current.buttonText}`
                }`}
              >
                {added ? (
                  <>
                    <Check weight="bold" className="w-4 h-4" />
                    <span>Đã thêm vào giỏ</span>
                  </>
                ) : (
                  <>
                    <Plus weight="bold" className="w-4 h-4" />
                    <span>Thử món ngay ({formatVND(current.price)})</span>
                  </>
                )}
              </button>

              <Link
                href={`/menu?category=${encodeURIComponent(current.stationName)}`}
                className="btn-tactile p-3 bg-paper hover:bg-paper-ink text-ink rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F]"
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
