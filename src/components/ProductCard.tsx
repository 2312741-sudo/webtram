"use client";

import React, { useState } from "react";
import { Plus, Check, Eye, Fire } from "@phosphor-icons/react/dist/ssr";
import { useCartStore } from "@/store/useCartStore";
import { formatVND, getOptimizedImageSrc } from "@/lib/utils";
import ScrollReveal from "./ScrollReveal";

export interface ProductData {
  id: string;
  name: string;
  categoryName: string;
  subCategory?: string | null;
  price: number;
  multiPrice?: string | null;
  image: string;
  description?: string | null;
  isFeatured?: boolean;
}

interface ProductCardProps {
  product: ProductData;
  onSelect?: (product: ProductData) => void;
  index?: number;
}

function getStationAccent(categoryName: string) {
  if (categoryName.includes("Trạm Sữa") && !categoryName.includes("Trạm Chanh")) {
    return { bg: "#2C6779", text: "#FFFFFF" };
  }
  if (categoryName.includes("Trạm Bánh")) {
    return { bg: "#A1373B", text: "#FFFFFF" };
  }
  return { bg: "#EC9D38", text: "#181C1F" };
}

const ProductCard = React.memo(function ProductCard({
  product,
  onSelect,
  index,
}: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);

  const accent = getStationAccent(product.categoryName);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        subCategory: product.subCategory || undefined,
        categoryName: product.categoryName,
      },
      1,
      false
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const staggerDelay = typeof index === "number" ? (index % 4) * 0.04 : 0;

  return (
    <ScrollReveal
      direction="up"
      distance={16}
      duration={0.35}
      delay={staggerDelay}
      className="h-full"
    >
      <article
        onClick={() => onSelect && onSelect(product)}
        className="product-card-perf card-hover-lift group h-full bg-paper-card rounded-2xl border border-ink/20 hover:border-ink cursor-pointer overflow-hidden flex flex-col justify-between"
      >
        <div>
          <div className="p-2 pb-0">
            <div className="relative aspect-square w-full bg-paper rounded-xl overflow-hidden border border-ink/10">
              <img
                src={getOptimizedImageSrc(product.image)}
                alt={product.name}
                width={500}
                height={500}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover md:group-hover:scale-[1.03] transition-transform duration-500 ease-out"
              />

              {product.isFeatured && (
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-[#A1373B] text-white text-[10px] font-bold uppercase px-2 py-1 rounded-md shadow-xs">
                  <Fire weight="fill" className="w-3 h-3 text-[#EC9D38]" />
                  <span>Bán chạy</span>
                </span>
              )}

              {product.subCategory && (
                <span
                  className="absolute bottom-2.5 left-2.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md shadow-xs"
                  style={{ backgroundColor: accent.bg, color: accent.text }}
                >
                  {product.subCategory}
                </span>
              )}

              <span className="hidden md:inline-flex md:opacity-0 md:group-hover:opacity-100 absolute bottom-2.5 right-2.5 transition-opacity duration-200 items-center gap-1 px-2.5 py-1 rounded-lg bg-paper-card text-ink text-[11px] font-bold border border-ink/20 shadow-sm pointer-events-none">
                <Eye weight="duotone" className="w-3.5 h-3.5 text-[#2C6779]" />
                <span>Chi tiết</span>
              </span>
            </div>
          </div>

          <div className="p-4 pb-3 space-y-1">
            <h3 className="font-serif font-semibold text-ink text-base leading-snug group-hover:text-[#A1373B] transition-colors line-clamp-1">
              {product.name}
            </h3>
            {product.description && (
              <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="pt-3 border-t border-ink/10 flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="font-serif font-semibold text-ink text-base">
                {formatVND(product.price)}
              </span>
              {product.multiPrice && (
                <span className="text-[10px] font-bold text-[#2C6779] -mt-0.5">
                  {product.multiPrice}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleQuickAdd}
              className={`btn-tactile flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl border-2 border-ink text-xs font-bold ${
                added
                  ? "bg-[#2C6779] text-white shadow-none"
                  : "bg-[#EC9D38] hover:bg-[#D1821F] text-ink shadow-[0_2px_0_#181C1F]"
              }`}
              title="Thêm vào giỏ hàng"
            >
              {added ? (
                <>
                  <Check weight="bold" className="w-3.5 h-3.5" />
                  <span>Đã thêm</span>
                </>
              ) : (
                <>
                  <Plus weight="bold" className="w-3.5 h-3.5" />
                  <span>Thêm</span>
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    </ScrollReveal>
  );
});

export default ProductCard;
