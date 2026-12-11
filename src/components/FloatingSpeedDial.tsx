"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChatsCircle,
  PhoneCall,
  MapPin,
  X,
  ArrowUpRight,
} from "@phosphor-icons/react/dist/ssr";
import BrandIcon from "./BrandIcon";
import TramRibbon from "./TramRibbon";

export default function FloatingSpeedDial() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-6 left-4 sm:left-6 z-40 gpu-layer">
      <AnimatePresence>
        {isOpen && (
          <>
            <div
              className="fixed inset-0 bg-ink/25 sm:hidden z-10"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-20 mb-3 w-72 bg-paper-card/95 md:backdrop-blur-md border border-ink/[0.08] rounded-[28px] overflow-hidden soft-shadow-elevated"
            >
              <TramRibbon height="h-1" shimmer />

              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-ink/15">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    <span className="font-serif font-semibold text-xs text-ink uppercase tracking-wider">
                      Hỗ trợ nhanh • Trạm
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Đóng bảng hỗ trợ"
                    className="p-1 text-ink hover:text-[#A1373B] rounded-lg hover:bg-ink/10"
                  >
                    <X weight="bold" className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  <a
                    href="https://www.facebook.com/messages/t/115777478290228"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-tactile flex items-center gap-3 p-2.5 bg-paper-card rounded-xl border border-ink/20 hover:border-ink hover:bg-[#FDF4E3] group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border border-ink/10 flex items-center justify-center shrink-0">
                      <BrandIcon name="messenger" className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-ink group-hover:text-[#A1373B] flex items-center gap-1">
                        <span>Chat Messenger</span>
                        <ArrowUpRight weight="bold" className="w-3 h-3 text-muted" />
                      </div>
                      <p className="text-[11px] text-muted truncate">
                        Tư vấn & nhận đơn ngay
                      </p>
                    </div>
                  </a>

                  <a
                    href="https://zalo.me/0941668405"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-tactile flex items-center gap-3 p-2.5 bg-paper-card rounded-xl border border-ink/20 hover:border-ink hover:bg-[#FDF4E3] group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border border-ink/10 flex items-center justify-center shrink-0">
                      <BrandIcon name="zalo" className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-ink group-hover:text-[#A1373B] flex items-center gap-1">
                        <span>Nhắn qua Zalo</span>
                        <ArrowUpRight weight="bold" className="w-3 h-3 text-muted" />
                      </div>
                      <p className="text-[11px] text-muted font-mono">
                        0941 668 405
                      </p>
                    </div>
                  </a>

                  <a
                    href="tel:0941668405"
                    className="btn-tactile flex items-center gap-3 p-2.5 bg-paper-card rounded-xl border border-ink/20 hover:border-ink hover:bg-[#FDF4E3] group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#A1373B] text-white flex items-center justify-center shrink-0">
                      <PhoneCall weight="duotone" className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-ink group-hover:text-[#A1373B]">
                        Hotline Đà Lạt
                      </div>
                      <p className="text-[11px] text-muted font-mono">
                        0941 668 405 (Bấm gọi)
                      </p>
                    </div>
                  </a>

                  <Link
                    href="/hours"
                    onClick={() => setIsOpen(false)}
                    className="btn-tactile flex items-center gap-3 p-2.5 bg-paper-card rounded-xl border border-ink/20 hover:border-ink hover:bg-[#FDF4E3] group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#2C6779] text-white flex items-center justify-center shrink-0">
                      <MapPin weight="duotone" className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-ink group-hover:text-[#A1373B]">
                        3 Chi Nhánh Đà Lạt
                      </div>
                      <p className="text-[11px] text-muted truncate">
                        Mở cửa: 19:00 – 24:00
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="btn-tactile sheen-surface relative flex items-center gap-2.5 px-4 py-3 bg-[#A1373B] hover:bg-[#7E2930] text-white rounded-full soft-shadow-elevated"
        aria-label="Hỗ trợ & Liên hệ Trạm"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#EC9D38]" aria-hidden="true" />
        {isOpen ? (
          <X weight="bold" className="w-5 h-5 text-white" />
        ) : (
          <ChatsCircle weight="duotone" className="w-5 h-5 text-white" />
        )}
        <span className="font-serif font-semibold text-xs uppercase tracking-wider hidden sm:inline">
          Liên hệ Trạm
        </span>
      </button>
    </div>
  );
}
