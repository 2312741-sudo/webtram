"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle,
  ShoppingBagOpen,
  X,
  ArrowRight,
} from "@phosphor-icons/react/dist/ssr";
import { useCartStore } from "@/store/useCartStore";
import { formatVND, getOptimizedImageSrc } from "@/lib/utils";
import TramRibbon from "./TramRibbon";

export default function CartToast() {
  const { toast, hideToast, setIsOpen } = useCartStore();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      hideToast();
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.timestamp}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-24 right-4 sm:right-6 z-50 max-w-sm w-[calc(100vw-2rem)] bg-paper-card/95 md:backdrop-blur-md border border-ink/[0.08] rounded-[24px] overflow-hidden soft-shadow-elevated"
        >
          <TramRibbon height="h-1" shimmer />
          <div className="p-3.5">
            <div className="flex items-start gap-3">
              <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-ink/25 bg-paper shrink-0">
                <img
                  src={getOptimizedImageSrc(toast.image)}
                  alt={toast.name}
                  width={48}
                  height={48}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <span className="absolute -bottom-1 -right-1 bg-[#A1373B] text-white text-[10px] font-bold rounded-full px-1 border border-white">
                  +{toast.quantity}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2C6779] uppercase tracking-wide">
                  <CheckCircle weight="fill" className="w-3.5 h-3.5 text-[#2C6779]" />
                  <span>Đã thêm vào giỏ</span>
                </div>
                <h4 className="font-serif font-semibold text-ink text-sm truncate leading-snug">
                  {toast.name}
                </h4>
                <p className="text-xs font-bold text-[#A1373B]">
                  {formatVND(toast.price * toast.quantity)}
                </p>
              </div>

              <button
                type="button"
                onClick={hideToast}
                className="p-1 text-ink/60 hover:text-ink rounded-lg hover:bg-ink/10 transition-colors"
                aria-label="Đóng thông báo"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-2.5 pt-2 border-t border-ink/10 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted">
                Đã lưu vào giỏ hàng
              </span>
              <button
                type="button"
                onClick={() => {
                  hideToast();
                  setIsOpen(true);
                }}
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#EC9D38] hover:bg-[#D1821F] text-ink font-semibold text-xs rounded-full soft-shadow-warm"
              >
                <ShoppingBagOpen weight="duotone" className="w-3.5 h-3.5" />
                <span>Xem giỏ</span>
                <ArrowRight weight="bold" className="w-3 h-3" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
