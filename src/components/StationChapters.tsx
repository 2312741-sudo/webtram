"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "framer-motion";
import {
  OrangeSlice,
  Drop,
  Cookie,
  ArrowRight,
  MapPin,
} from "@phosphor-icons/react/dist/ssr";
import TramRibbon from "./TramRibbon";
import { useIsDesktop } from "@/lib/useIsDesktop";
import { getOptimizedImageSrc } from "@/lib/utils";

interface ChapterData {
  num: string;
  id: string;
  station: string;
  signHeadline: string;
  subtitle: string;
  desc: string;
  address: string;
  mainImage: string;
  detailImage: string;
  color: string;
  colorDark: string;
  textOnBrand: string;
  softBg: string;
  highlights: string[];
  link: string;
}

const CHAPTERS: ChapterData[] = [
  {
    num: "01",
    id: "tram-chanh",
    station: "Trạm Chanh",
    signHeadline: "Trà Chanh Tươi & Bánh Lăn",
    subtitle: "Vị thanh mát nguyên bản từ trà ô long cao nguyên",
    desc: "Trà Olong thượng hạng ủ mỗi mẻ kết hợp chanh tươi, xoài chín, mãng cầu và dâu tằm Đà Lạt. Đi kèm mẻ bánh lăn nướng vỏ giòn rụm thơm bơ sữa.",
    address: "09 Hải Thượng, Phường Cam Ly",
    mainImage: "/images/products/trachanh.png",
    detailImage: "/images/products/banhlanlon.png",
    color: "#EC9D38",
    colorDark: "#9A6112",
    textOnBrand: "#181C1F",
    softBg: "#FDF4E3",
    highlights: ["Trà Olong Chanh Tươi", "Trà Xoài & Quả Mọng", "Bánh Lăn Phô Mai Chảy"],
    link: "/menu?category=Trạm Chanh",
  },
  {
    num: "02",
    id: "tram-sua",
    station: "Trạm Sữa",
    signHeadline: "Sữa Đậu Nành & Bánh Tam Giác",
    subtitle: "Sữa bò tươi nguyên chất nấu cùng hạt hữu cơ",
    desc: "Sữa bò tươi Đà Lạt nấu chậm giữ nguyên độ béo tự nhiên cùng đậu nành, hạt điều, bí đỏ và cốm rang. Uống nóng hổi kèm bánh tam giác nướng ấm lòng.",
    address: "44 Yersin, Phường Xuân Hương",
    mainImage: "/images/products/suadaunanhhanhnhan.png",
    detailImage: "/images/products/banhtamgiac.png",
    color: "#2C6779",
    colorDark: "#1E4B59",
    textOnBrand: "#FFFFFF",
    softBg: "#E8F1F4",
    highlights: ["Sữa Đậu Nành Hạt Điều", "Sữa Cốm Rang Nóng", "Bánh Tam Giác Trứng Muối"],
    link: "/menu?category=Trạm Sữa",
  },
  {
    num: "03",
    id: "tram-banh",
    station: "Trạm Bánh",
    signHeadline: "Cà Phê, Bơ Coco & Tart Nướng",
    subtitle: "Đặc sản bơ sáp cốt dừa và mẻ bánh vàng ruộm",
    desc: "Cà phê phin Việt Nam đậm đà phủ kem trứng bông mịn, bơ sáp Đà Lạt dầm cốt dừa béo ngậy cùng tart trứng ngàn lớp và waffle nướng thơm nức.",
    address: "46 Yersin, Phường Xuân Hương",
    mainImage: "/images/products/bococo.png",
    detailImage: "/images/products/tarttrung.png",
    color: "#A1373B",
    colorDark: "#7E2930",
    textOnBrand: "#FFFFFF",
    softBg: "#FAECEC",
    highlights: ["Bơ Coco Cốt Dừa", "Cà Phê Kem Trứng", "Tart Trứng & Waffle Nướng"],
    link: "/menu?category=Trạm Bánh",
  },
];

function ChapterIcon({ id, className }: { id: string; className?: string }) {
  if (id === "tram-chanh") return <OrangeSlice weight="duotone" className={className} />;
  if (id === "tram-sua") return <Drop weight="duotone" className={className} />;
  return <Cookie weight="duotone" className={className} />;
}

/** Mounted strictly on desktop (>= 1024px) so mobile incurs zero useScroll listener overhead. */
function DesktopStationChapters() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (prefersReduced) return;
    const nextIdx = latest < 0.34 ? 0 : latest < 0.67 ? 1 : 2;
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const active = CHAPTERS[activeIndex];

  return (
    <div ref={containerRef} className="lg:min-h-[210vh]">
      <div className="sticky top-24 py-4">
        <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram overflow-hidden">
          <TramRibbon height="h-1.5" />

          <div className="p-8 xl:p-10 grid grid-cols-12 gap-8 items-center min-h-[540px]">
            <div className="col-span-6 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[#2C6779] block">
                  Hệ sinh thái 3 Trạm hương vị
                </span>
                <h2
                  id="stations-heading"
                  className="font-serif text-3xl xl:text-4xl font-semibold text-ink leading-tight"
                >
                  Ba Trạm Dừng Chân Đặc Trưng
                </h2>
              </div>

              <div className="space-y-2.5">
                {CHAPTERS.map((chap, idx) => {
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`w-full text-left p-4 rounded-2xl border transition-colors duration-200 flex items-start gap-3.5 ${
                        isSelected
                          ? "bg-paper border-ink shadow-xs"
                          : "bg-transparent border-ink/10 hover:border-ink/30 hover:bg-paper/40"
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-ink/15 transition-colors"
                        style={{
                          backgroundColor: isSelected ? chap.color : chap.softBg,
                          color: isSelected ? chap.textOnBrand : chap.colorDark,
                        }}
                      >
                        <ChapterIcon id={chap.id} className="w-5 h-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif text-lg font-semibold text-ink">
                            {chap.num} · {chap.station}
                          </span>
                          <span
                            className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                            style={{
                              backgroundColor: chap.softBg,
                              color: chap.colorDark,
                            }}
                          >
                            {chap.signHeadline.split("&")[0].trim()}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="mt-1.5 space-y-2">
                            <p className="text-xs text-ink/80 leading-relaxed">
                              {chap.desc}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                              <MapPin
                                weight="duotone"
                                className="w-3.5 h-3.5"
                                style={{ color: chap.colorDark }}
                              />
                              <span>{chap.address}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 flex items-center gap-4">
                <Link
                  href={active.link}
                  className="btn-tactile inline-flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-ink font-bold text-xs uppercase tracking-wider shadow-[0_3px_0_#181C1F]"
                  style={{
                    backgroundColor: active.color,
                    color: active.textOnBrand,
                  }}
                >
                  <span>Khám phá {active.station}</span>
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>

                <div className="flex items-center gap-1.5 ml-auto" aria-hidden="true">
                  {CHAPTERS.map((c, idx) => (
                    <span
                      key={c.id}
                      className="h-1.5 rounded-full transition-[width,background-color] duration-300"
                      style={{
                        width: idx === activeIndex ? "28px" : "8px",
                        backgroundColor: idx === activeIndex ? c.color : "#D6CEC0",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-12 gap-3.5 items-stretch"
                >
                  <div className="col-span-8 aspect-[4/5] rounded-2xl overflow-hidden border-2 border-ink bg-paper">
                    <img
                      src={getOptimizedImageSrc(active.mainImage)}
                      alt={active.station}
                      width={500}
                      height={500}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="col-span-4 flex flex-col gap-3.5">
                    <div className="flex-1 rounded-2xl overflow-hidden border-2 border-ink bg-paper">
                      <img
                        src={getOptimizedImageSrc(active.detailImage)}
                        alt={active.signHeadline}
                        width={500}
                        height={500}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </div>
                    <div
                      className="rounded-2xl p-4 border-2 border-ink flex flex-col justify-between"
                      style={{
                        backgroundColor: active.color,
                        color: active.textOnBrand,
                      }}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">
                        Món nổi bật
                      </span>
                      <ul className="mt-2 space-y-1 text-xs font-bold leading-snug">
                        {active.highlights.map((h) => (
                          <li key={h} className="truncate">
                            • {h}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Dealt Moment #1 (photo-chapters): Desktop mounts sticky scroll chapters; mobile renders clean zero-scroll-listener cards. */
export default function StationChapters() {
  const isDesktop = useIsDesktop();
  const fallback = CHAPTERS[0];

  return (
    <section
      data-moment="photo-chapters"
      className="relative max-w-[1200px] mx-auto px-5 sm:px-8"
      aria-labelledby="stations-heading"
    >
      {/* Desktop Sticky Interactive Chapter Stage */}
      <div className="hidden lg:block">
        {isDesktop ? (
          <DesktopStationChapters />
        ) : (
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram overflow-hidden">
            <TramRibbon height="h-1.5" />
            <div className="p-8 xl:p-10 grid grid-cols-12 gap-8 items-center min-h-[540px]">
              <div className="col-span-6 space-y-5">
                <span className="text-xs font-bold uppercase tracking-widest text-[#2C6779] block">
                  Hệ sinh thái 3 Trạm hương vị
                </span>
                <h2 className="font-serif text-3xl xl:text-4xl font-semibold text-ink leading-tight">
                  Ba Trạm Dừng Chân Đặc Trưng
                </h2>
                <p className="text-sm text-ink/80 leading-relaxed">{fallback.desc}</p>
              </div>
              <div className="col-span-6 aspect-[4/3] rounded-2xl overflow-hidden border-2 border-ink bg-paper">
                <img
                  src={getOptimizedImageSrc(fallback.mainImage)}
                  alt={fallback.station}
                  width={500}
                  height={500}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tablet / Mobile Clean Stacked Layout (zero scroll listeners) */}
      <div className="lg:hidden space-y-6">
        <div className="max-w-xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#2C6779] block">
            Hệ sinh thái 3 Trạm hương vị
          </span>
          <h2 className="font-serif text-3xl font-semibold text-ink">
            Ba Trạm Dừng Chân Đặc Trưng
          </h2>
          <p className="text-sm text-ink/75">
            Chọn món từ trạm bạn yêu thích hoặc kết hợp nhiều trạm trong cùng một đơn hàng.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CHAPTERS.map((chap) => (
            <div
              key={chap.id}
              className="bg-paper-card rounded-2xl border-2 border-ink overflow-hidden flex flex-col justify-between shadow-tram-card"
            >
              <div>
                <div className="h-1.5 w-full" style={{ backgroundColor: chap.color }} />
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg"
                      style={{
                        backgroundColor: chap.softBg,
                        color: chap.colorDark,
                      }}
                    >
                      <ChapterIcon id={chap.id} className="w-3.5 h-3.5" />
                      <span>{chap.num} · {chap.station}</span>
                    </span>
                  </div>

                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-ink/15 bg-paper">
                    <img
                      src={getOptimizedImageSrc(chap.mainImage)}
                      alt={chap.station}
                      width={500}
                      height={500}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-serif text-xl font-semibold text-ink">
                      {chap.signHeadline}
                    </h3>
                    <p className="text-xs text-ink/75 leading-relaxed">
                      {chap.desc}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5">
                <Link
                  href={chap.link}
                  className="btn-tactile w-full py-3 rounded-xl border-2 border-ink font-bold text-xs uppercase tracking-wider shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: chap.color,
                    color: chap.textOnBrand,
                  }}
                >
                  <span>Xem menu {chap.station}</span>
                  <ArrowRight weight="bold" className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
