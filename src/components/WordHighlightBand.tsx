"use client";

import React, { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
  MotionValue,
} from "framer-motion";
import { ArrowRight, MapPin } from "@phosphor-icons/react/dist/ssr";
import TramRibbon from "./TramRibbon";
import ScrollReveal from "./ScrollReveal";
import { useIsDesktop } from "@/lib/useIsDesktop";

interface HighlightWordProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  isAccent: boolean;
}

function HighlightWord({ word, progress, range, isAccent }: HighlightWordProps) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  return (
    <motion.span
      style={{ opacity }}
      className={isAccent ? "text-[#EC9D38]" : "text-[#F6F0E4]"}
    >
      {word}{" "}
    </motion.span>
  );
}

const STATEMENT_WORDS = [
  "Không",
  "siro",
  "hương",
  "liệu",
  "nhân",
  "tạo,",
  "không",
  "hóa",
  "chất",
  "bảo",
  "quản.",
  "Từng",
  "ly",
  "trà",
  "ô",
  "long,",
  "chai",
  "sữa",
  "đậu",
  "nành",
  "nóng",
  "hổi",
  "và",
  "mẻ",
  "bánh",
  "lăn",
  "nướng",
  "được",
  "hoàn",
  "thành",
  "mỗi",
  "tối",
  "giữa",
  "phố",
  "núi",
  "Đà",
  "Lạt",
  "để",
  "trao",
  "bạn",
  "vị",
  "ngọt",
  "lành",
  "trọn",
  "vẹn.",
];

const ACCENT_INDEXES = new Set([12, 13, 14, 15, 17, 18, 19, 20, 24, 25, 26, 35, 36]);

function DesktopWordScrub() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.85", "end 0.48"],
  });

  return (
    <div ref={containerRef}>
      <h2
        id="philosophy-heading"
        className="font-serif text-2xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.24] tracking-[-0.025em] max-w-4xl"
      >
        {STATEMENT_WORDS.map((word, idx) => {
          const start = (idx / STATEMENT_WORDS.length) * 0.85;
          const end = Math.min(1, start + 0.14);
          return (
            <HighlightWord
              key={idx}
              word={word}
              progress={scrollYProgress}
              range={[start, end]}
              isAccent={ACCENT_INDEXES.has(idx)}
            />
          );
        })}
      </h2>
    </div>
  );
}

/** Dealt Moment #2 (word-highlight): Desktop scrubs per-word opacity on scroll; mobile renders crisp static statement via ScrollReveal (zero scroll hooks). */
export default function WordHighlightBand() {
  const isDesktop = useIsDesktop();
  const prefersReduced = useReducedMotion();

  return (
    <section
      data-moment="word-highlight"
      className="max-w-[1200px] mx-auto px-5 sm:px-8"
      aria-labelledby="philosophy-heading"
    >
      <div className="relative bg-[#16262C] text-[#F6F0E4] rounded-[32px] border border-white/10 soft-shadow-elevated overflow-hidden">
        <TramRibbon height="h-1.5" shimmer />
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(236,157,56,0.16) 0%, transparent 70%)" }}
          aria-hidden="true"
        />

        <div className="relative p-7 sm:p-12 lg:p-14 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#EC9D38]">
              Triết lý phục vụ của Trạm
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F6F0E4]/75">
              <MapPin weight="duotone" className="w-3.5 h-3.5 text-[#EC9D38]" />
              <span>Phục vụ 19:00 – 24:00 mỗi tối tại Đà Lạt</span>
            </span>
          </div>

          {isDesktop && !prefersReduced ? (
            <DesktopWordScrub />
          ) : (
            <ScrollReveal direction="up" distance={14} duration={0.45}>
              <h2
                id="philosophy-heading"
                className="font-serif text-2xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.24] tracking-[-0.025em] max-w-4xl"
              >
                {STATEMENT_WORDS.map((word, idx) => (
                  <span
                    key={idx}
                    className={ACCENT_INDEXES.has(idx) ? "text-[#EC9D38]" : "text-[#F6F0E4]"}
                  >
                    {word}{" "}
                  </span>
                ))}
              </h2>
            </ScrollReveal>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3.5">
            <Link
              href="/contact"
              className="btn-tactile sheen-surface inline-flex items-center gap-2 px-6 py-3.5 bg-[#A1373B] hover:bg-[#7E2930] text-white font-semibold text-xs sm:text-sm rounded-full border border-white/15"
            >
              <span>Liên hệ với Trạm</span>
              <ArrowRight weight="bold" className="w-4 h-4" />
            </Link>

            <Link
              href="/hours"
              className="btn-tactile inline-flex items-center gap-2 px-5 py-3.5 bg-[#2C6779] hover:bg-[#1E4B59] text-white font-semibold text-xs sm:text-sm rounded-full border border-white/15"
            >
              <span>Xem bản đồ 3 trạm</span>
            </Link>
          </div>
        </div>

        <TramRibbon height="h-1.5" shimmer />
      </div>
    </section>
  );
}
