"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, ShoppingBagOpen } from "@phosphor-icons/react/dist/ssr";
import { ProductData } from "./ProductCard";
import { useCartStore } from "@/store/useCartStore";
import { formatVND, getOptimizedImageSrc } from "@/lib/utils";
import TramRibbon from "./TramRibbon";

interface ProductModalProps {
  product: ProductData | null;
  onClose: () => void;
}

export default function ProductModal({ product, onClose }: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCartStore();

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  const handleAdd = () => {
    if (!product) return;
    addItem(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        subCategory: product.subCategory || undefined,
        categoryName: product.categoryName,
      },
      quantity
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Flat 45% ink dim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-ink/50"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-lg bg-paper-card rounded-3xl border-2 border-ink shadow-tram overflow-hidden z-10"
            role="dialog"
            aria-modal="true"
            aria-label={product.name}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết món"
              className="btn-tactile absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-paper-card border-2 border-ink flex items-center justify-center text-ink hover:text-[#A1373B] shadow-xs"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>

            <div className="relative aspect-video w-full bg-paper overflow-hidden">
              <img
                src={getOptimizedImageSrc(product.image)}
                alt={product.name}
                width={500}
                height={500}
                decoding="async"
                className="w-full h-full object-cover"
              />
              {product.categoryName && (
                <span className="absolute bottom-3 left-3 bg-[#A1373B] text-white text-xs font-bold px-2.5 py-1 rounded-lg uppercase shadow-xs">
                  {product.categoryName}
                </span>
              )}
            </div>

            <TramRibbon height="h-1" />

            <div className="p-6 space-y-4">
              <div>
                {product.subCategory && (
                  <span className="text-xs font-bold text-[#2C6779] uppercase tracking-wide">
                    {product.subCategory}
                  </span>
                )}
                <h2 className="font-serif text-2xl font-semibold text-ink mt-0.5">
                  {product.name}
                </h2>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-serif text-2xl font-bold text-[#A1373B]">
                    {formatVND(product.price)}
                  </span>
                  {product.multiPrice && (
                    <span className="text-xs font-bold text-ink bg-[#FDF4E3] px-2.5 py-0.5 rounded-md border border-ink/20">
                      {product.multiPrice}
                    </span>
                  )}
                </div>
              </div>

              {product.description && (
                <p className="text-sm text-ink/80 leading-relaxed bg-paper p-3.5 rounded-xl border border-ink/10">
                  {product.description}
                </p>
              )}

              <div className="pt-2 flex items-center gap-3.5">
                <div className="flex items-center border-2 border-ink rounded-xl bg-paper overflow-hidden shadow-[0_2px_0_#181C1F]">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    aria-label="Giảm số lượng"
                    className="p-2.5 hover:bg-ink/10 text-ink transition-colors"
                  >
                    <Minus weight="bold" className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-bold text-ink min-w-[34px] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    aria-label="Tăng số lượng"
                    className="p-2.5 hover:bg-ink/10 text-ink transition-colors"
                  >
                    <Plus weight="bold" className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="btn-tactile flex-1 py-3 px-5 bg-[#EC9D38] hover:bg-[#D1821F] text-ink font-bold text-xs sm:text-sm rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2 uppercase tracking-wider"
                >
                  <ShoppingBagOpen weight="duotone" className="w-4 h-4" />
                  <span>Thêm vào giỏ ({formatVND(product.price * quantity)})</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
