"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { MapPin, Clock, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import BrandIcon from "./BrandIcon";
import { getOptimizedImageSrc } from "@/lib/utils";

interface BranchItem {
  id: string;
  name: string;
  tag: string;
  address: string;
  hours: string;
  highlight: string;
  mapsUrl: string;
  image: string;
  accentHex: string;
  softBg: string;
  textDark: string;
}

const BRANCHES: BranchItem[] = [
  {
    id: "chanh",
    name: "Trạm Chanh",
    tag: "Trà Trái Cây & Bánh Lăn",
    address: "09 Hải Thượng, Phường Cam Ly, TP. Đà Lạt",
    hours: "19:00 - 24:00",
    highlight: "Trà Olong hoa quả tự nhiên, trà chanh tươi thanh mát & bánh lăn nướng giòn.",
    mapsUrl: "https://maps.google.com/?q=09+Hai+Thuong+Da+Lat",
    image: "/images/products/trachanh.png",
    accentHex: "#EC9D38",
    softBg: "#FDF4E3",
    textDark: "#9A6112",
  },
  {
    id: "sua",
    name: "Trạm Sữa",
    tag: "Sữa Hạt & Bánh Tam Giác",
    address: "44 Yersin, Phường Xuân Hương, TP. Đà Lạt",
    hours: "19:00 - 24:00",
    highlight: "Sữa bò tươi nguyên chất kết hợp hạt hữu cơ béo bùi & bánh tam giác nướng ấm nóng.",
    mapsUrl: "https://maps.google.com/?q=44+Yersin+Da+Lat",
    image: "/images/products/suadaunanhhanhnhan.png",
    accentHex: "#2C6779",
    softBg: "#E8F1F4",
    textDark: "#1E4B59",
  },
  {
    id: "banh",
    name: "Trạm Bánh",
    tag: "Cà Phê, Bơ Coco & Waffle",
    address: "46 Yersin, Phường Xuân Hương, TP. Đà Lạt",
    hours: "19:00 - 24:00",
    highlight: "Cà phê đậm vị Việt Nam, đặc sản bơ sáp cốt dừa & bánh waffle nướng thơm lừng.",
    mapsUrl: "https://maps.google.com/?q=46+Yersin+Da+Lat",
    image: "/images/products/bococo.png",
    accentHex: "#A1373B",
    softBg: "#FAECEC",
    textDark: "#7E2930",
  },
];

/** Editorial 12-column interactive branch directory replacing repetitive 3-card row. */
export default function BranchShowcase() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const prefersReduced = useReducedMotion();
  const active = BRANCHES[selectedIdx];

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8" aria-labelledby="branches-heading">
      <div className="mb-8 max-w-2xl space-y-2">
        <span className="text-xs font-bold text-[#A1373B] uppercase tracking-widest block">
          Địa chỉ ghé quán
        </span>
        <h2 id="branches-heading" className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
          3 Chi Nhánh Trạm Tại Đà Lạt
        </h2>
        <p className="text-sm text-ink/75">
          Tất cả các trạm đều mở cửa đón khách từ{" "}
          <strong className="text-[#A1373B] font-bold">19:00 đến 24:00</strong> mỗi tối (Thứ 2 → Chủ Nhật).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 5 cols: Soft color-coded interactive directory */}
        <div className="lg:col-span-5 flex flex-col gap-3.5">
          {BRANCHES.map((branch, idx) => {
            const isSelected = idx === selectedIdx;
            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`sheen-surface relative text-left p-5 rounded-[28px] border transition-all duration-200 overflow-hidden ${
                  isSelected
                    ? "bg-paper-card border-ink/15 soft-shadow-elevated"
                    : "bg-paper-card/75 border-ink/[0.07] hover:border-ink/15 hover:bg-paper-card soft-shadow-warm"
                }`}
              >
                <span
                  className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-30"
                  style={{
                    background: `radial-gradient(circle, ${branch.accentHex} 0%, transparent 70%)`,
                  }}
                  aria-hidden="true"
                />
                <div className="relative space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-serif text-xl font-semibold text-ink">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: branch.accentHex }}
                        aria-hidden="true"
                      />
                      <span>{branch.name}</span>
                    </span>
                    <span
                      className="text-[11px] font-bold px-3 py-1 rounded-full"
                      style={{
                        backgroundColor: branch.softBg,
                        color: branch.textDark,
                      }}
                    >
                      {branch.hours}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-muted uppercase tracking-wide pl-4">
                    {branch.tag}
                  </div>
                  <div className="text-xs font-medium text-ink/80 flex items-start gap-1.5 pt-0.5 pl-4">
                    <MapPin weight="duotone" className="w-4 h-4 shrink-0 mt-0.5" style={{ color: branch.accentHex }} />
                    <span>{branch.address}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right 7 cols: Active Branch Spotlight */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="h-full bg-paper-card rounded-[32px] border border-ink/[0.07] soft-shadow-elevated overflow-hidden grid grid-cols-1 sm:grid-cols-12 p-3 gap-4"
            >
              <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-paper rounded-[24px] overflow-hidden">
                <img
                  src={getOptimizedImageSrc(active.image)}
                  alt={active.name}
                  width={500}
                  height={500}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="sm:col-span-7 p-3 sm:p-5 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-bold px-3 py-1 rounded-full"
                      style={{
                        backgroundColor: active.softBg,
                        color: active.textDark,
                      }}
                    >
                      {active.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2C6779]">
                      <Clock weight="duotone" className="w-4 h-4" />
                      <span>Mở hàng ngày</span>
                    </span>
                  </div>

                  <div>
                    <div className="font-serif text-3xl sm:text-4xl font-semibold text-ink leading-none">
                      {active.hours}
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-ink mt-2">
                      {active.name}
                    </h3>
                  </div>

                  <div className="flex items-start gap-2 text-sm font-medium text-ink/90">
                    <MapPin weight="duotone" className="w-4 h-4 shrink-0 mt-1" style={{ color: active.accentHex }} />
                    <span>{active.address}</span>
                  </div>

                  <p className="text-xs sm:text-sm text-ink/75 leading-relaxed bg-paper/75 p-4 rounded-[20px]">
                    {active.highlight}
                  </p>
                </div>

                <a
                  href={active.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-tactile sheen-surface w-full py-3.5 px-5 bg-ink hover:bg-ink-soft text-paper-card font-semibold text-xs sm:text-sm rounded-full soft-shadow-warm flex items-center justify-center gap-2.5"
                >
                  <BrandIcon name="google-maps" className="w-4 h-4" />
                  <span>Mở Google Maps chỉ đường</span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5 opacity-80" />
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
