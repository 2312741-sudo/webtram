"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Trash,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBagOpen,
} from "@phosphor-icons/react/dist/ssr";
import { useCartStore } from "@/store/useCartStore";
import { formatVND, getOptimizedImageSrc } from "@/lib/utils";
import TramRibbon from "./TramRibbon";

export default function CartDrawer() {
  const [mounted, setMounted] = useState(false);
  const {
    items,
    isOpen,
    setIsOpen,
    updateQuantity,
    removeItem,
    clearCart,
    getTotalAmount,
    getTotalCount,
  } = useCartStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const totalAmount = getTotalAmount();
  const totalCount = getTotalCount();

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-ink/50"
            onClick={() => setIsOpen(false)}
          />

          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative w-full max-w-md bg-paper h-full shadow-2xl flex flex-col z-10 border-l-2 border-ink"
            role="dialog"
            aria-modal="true"
            aria-label="Giỏ hàng"
          >
            {/* Header */}
            <div className="p-5 bg-[#FDF4E3] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-ink text-[#EC9D38] rounded-xl">
                  <ShoppingBagOpen weight="duotone" className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-lg font-semibold text-ink uppercase leading-none">
                    Giỏ hàng của bạn
                  </h2>
                  <span className="text-[11px] font-semibold text-muted">
                    {totalCount} phần món được chọn
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 text-ink hover:text-[#A1373B] rounded-xl hover:bg-ink/10 transition-colors border border-ink/20"
                aria-label="Đóng giỏ hàng"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>
            </div>
            <TramRibbon height="h-1" />

            {/* Item List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-muted">
                  <div className="p-4 bg-paper-card rounded-2xl border border-dashed border-ink/25 mb-3">
                    <ShoppingBagOpen weight="duotone" className="w-12 h-12 text-[#2C6779]" />
                  </div>
                  <p className="font-bold text-ink text-base mb-1">
                    Giỏ hàng đang trống
                  </p>
                  <p className="text-xs text-muted mb-4 max-w-xs">
                    Bạn chưa chọn món nào. Hãy khám phá thực đơn tươi ngon của Trạm nhé.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="btn-tactile px-5 py-2.5 bg-[#A1373B] text-white text-xs font-bold uppercase tracking-wider rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] hover:bg-[#7E2930]"
                  >
                    Khám Phá Thực Đơn
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex items-center gap-3.5 p-3 bg-paper-card rounded-2xl border border-ink/20 shadow-xs"
                  >
                    <img
                      src={getOptimizedImageSrc(item.image)}
                      alt={item.name}
                      width={64}
                      height={64}
                      decoding="async"
                      className="w-16 h-16 rounded-xl object-cover border border-ink/15 bg-paper shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-ink text-sm truncate leading-snug">
                        {item.name}
                      </h4>
                      {item.subCategory && (
                        <span className="text-[11px] font-semibold text-[#2C6779] block truncate">
                          {item.subCategory}
                        </span>
                      )}
                      <span className="text-xs font-bold text-[#A1373B] block mt-0.5">
                        {formatVND(item.price)}
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <div className="flex items-center border-2 border-ink rounded-lg bg-paper overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          className="p-1 hover:bg-ink/10 text-ink transition-colors"
                          aria-label="Giảm số lượng"
                        >
                          <Minus weight="bold" className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-bold text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          className="p-1 hover:bg-ink/10 text-ink transition-colors"
                          aria-label="Tăng số lượng"
                        >
                          <Plus weight="bold" className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-muted hover:text-[#A1373B] transition-colors p-1"
                        aria-label="Xóa món"
                      >
                        <Trash weight="duotone" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer / Summary */}
            {items.length > 0 && (
              <div className="p-5 border-t-2 border-ink bg-paper-card space-y-4">
                <div className="flex justify-between items-center text-sm font-bold text-ink">
                  <span>Tổng tiền ({totalCount} phần):</span>
                  <span className="font-serif text-2xl font-bold text-[#A1373B]">
                    {formatVND(totalAmount)}
                  </span>
                </div>

                <div className="space-y-2">
                  <Link
                    href="/cart"
                    onClick={() => setIsOpen(false)}
                    className="btn-tactile w-full py-3.5 px-4 bg-[#A1373B] hover:bg-[#7E2930] text-white font-bold text-sm rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2 uppercase tracking-wider"
                  >
                    <span>Tiến hành đặt hàng</span>
                    <ArrowRight weight="bold" className="w-4 h-4" />
                  </Link>

                  <button
                    type="button"
                    onClick={clearCart}
                    className="w-full py-2 text-center text-xs font-semibold text-muted hover:text-[#A1373B] transition-colors"
                  >
                    Xóa sạch giỏ hàng
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
