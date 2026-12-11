"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  MagnifyingGlass,
  SlidersHorizontal,
  X,
  ArrowsDownUp,
  Clock,
  ArrowRight,
  SquaresFour,
  OrangeSlice,
  Drop,
  Cookie,
} from "@phosphor-icons/react/dist/ssr";
import ProductGrid from "@/components/ProductGrid";
import { ProductData } from "@/components/ProductCard";
import ScrollReveal from "@/components/ScrollReveal";
import TramRibbon from "@/components/TramRibbon";

interface CategoryData {
  id: string;
  name: string;
  slug: string;
}

interface MenuClientProps {
  initialProducts: ProductData[];
  categories: CategoryData[];
}

function getCategoryStyle(name: string) {
  if (name === "Trạm Chanh") {
    return {
      activeBg: "#EC9D38",
      activeText: "#181C1F",
      icon: OrangeSlice,
      dot: "#EC9D38",
    };
  }
  if (name === "Trạm Sữa") {
    return {
      activeBg: "#2C6779",
      activeText: "#FFFFFF",
      icon: Drop,
      dot: "#2C6779",
    };
  }
  if (name === "Trạm Bánh") {
    return {
      activeBg: "#A1373B",
      activeText: "#FFFFFF",
      icon: Cookie,
      dot: "#A1373B",
    };
  }
  return {
    activeBg: "#181C1F",
    activeText: "#F6F0E4",
    icon: SquaresFour,
    dot: "#181C1F",
  };
}

function getStationRank(name: string) {
  if (name.includes("Trạm Chanh")) return 0;
  if (name.includes("Trạm Sữa")) return 1;
  if (name.includes("Trạm Bánh")) return 2;
  return 3;
}

export default function MenuClient({
  initialProducts,
  categories,
}: MenuClientProps) {
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get("category") || "all";

  const [activeCategory, setActiveCategory] = useState<string>(initialCategoryParam);
  const [activeSubCategory, setActiveSubCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc">("default");

  const sortedCategories = useMemo(
    () =>
      [...categories].sort(
        (a, b) => getStationRank(a.name) - getStationRank(b.name)
      ),
    [categories]
  );

  const availableSubCategories = useMemo(() => {
    const subs = new Set<string>();
    initialProducts.forEach((p) => {
      const matchCat =
        activeCategory === "all" || p.categoryName.includes(activeCategory);
      if (matchCat && p.subCategory) {
        subs.add(p.subCategory);
      }
    });
    return Array.from(subs);
  }, [initialProducts, activeCategory]);

  const filteredProducts = useMemo(() => {
    let result = initialProducts.filter((p) => {
      const matchCat =
        activeCategory === "all" || p.categoryName.includes(activeCategory);
      const matchSub =
        activeSubCategory === "all" || p.subCategory === activeSubCategory;
      const query = searchQuery.toLowerCase().trim();
      const matchQuery =
        !query ||
        p.name.toLowerCase().includes(query) ||
        (p.subCategory && p.subCategory.toLowerCase().includes(query)) ||
        (p.description && p.description.toLowerCase().includes(query));

      return matchCat && matchSub && matchQuery;
    });

    if (sortBy === "price-asc") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [initialProducts, activeCategory, activeSubCategory, searchQuery, sortBy]);

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 space-y-8">
      {/* Header Banner */}
      <ScrollReveal direction="up" delay={0.04} className="text-center max-w-2xl mx-auto space-y-3.5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-paper-card border border-ink/[0.08] soft-shadow-warm text-ink text-xs font-semibold tracking-wide">
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-[#EC9D38]" />
            <span className="w-2 h-2 rounded-full bg-[#2C6779]" />
            <span className="w-2 h-2 rounded-full bg-[#A1373B]" />
          </span>
          <span>Thực Đơn Tươi Mới • Pha Chế Trực Tiếp</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-ink leading-tight">
          Thực Đơn Trạm
        </h1>
        <TramRibbon height="h-1.5" rounded shimmer className="max-w-[140px] mx-auto opacity-90" />
        <p className="text-sm text-ink/75">
          Trà trái cây tự nhiên, sữa hạt bổ dưỡng &amp; bánh nướng nóng hổi mỗi tối (19:00 – 24:00).
        </p>
      </ScrollReveal>

      {/* Search & Category Filter Section */}
      <div className="space-y-5">
        {/* Search bar & Sorting */}
        <ScrollReveal
          direction="up"
          delay={0.08}
          className="flex flex-col sm:flex-row items-center justify-between gap-3 max-w-2xl mx-auto"
        >
          <div className="relative w-full flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm món (ví dụ: trà chanh, bơ coco, bánh lăn...)"
              aria-label="Tìm kiếm món ăn hoặc thức uống"
              className="w-full pl-11 pr-10 py-3 rounded-full bg-paper-card border border-ink/[0.09] text-sm font-medium text-ink placeholder:text-muted/70 soft-shadow-warm focus:outline-none focus:border-[#2C6779] transition-colors"
            />
            <MagnifyingGlass
              weight="bold"
              className="w-4 h-4 text-ink/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                aria-label="Xóa tìm kiếm"
              >
                <X weight="bold" className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <div className="flex items-center gap-2 bg-paper-card border border-ink/[0.09] rounded-full px-4 py-3 soft-shadow-warm text-xs font-semibold text-ink w-full sm:w-auto">
              <ArrowsDownUp weight="duotone" className="w-4 h-4 text-[#2C6779] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sắp xếp thực đơn"
                className="bg-transparent text-ink font-semibold focus:outline-none cursor-pointer pr-1"
              >
                <option value="default">Sắp xếp: Mặc định</option>
                <option value="price-asc">Giá: Thấp đến cao</option>
                <option value="price-desc">Giá: Cao đến thấp</option>
              </select>
            </div>
          </div>
        </ScrollReveal>

        {/* Main 3-Color Station Tabs with shared-element pill (Trạm Chanh -> Trạm Sữa -> Trạm Bánh) */}
        <ScrollReveal
          direction="up"
          delay={0.12}
          className="flex flex-wrap items-center justify-center gap-2.5 pt-1"
        >
          {[{ id: "all", name: "Tất cả", slug: "all" }, ...sortedCategories].map((cat) => {
            const isAll = cat.id === "all";
            const isActive = activeCategory === (isAll ? "all" : cat.name);
            const count = isAll
              ? initialProducts.length
              : initialProducts.filter((p) => p.categoryName.includes(cat.name)).length;
            const style = getCategoryStyle(cat.name);
            const Icon = style.icon;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(isAll ? "all" : cat.name);
                  setActiveSubCategory("all");
                }}
                className={`relative px-4 py-2.5 rounded-full border text-xs font-semibold transition-all flex items-center gap-2 overflow-hidden ${
                  isActive
                    ? "border-transparent soft-shadow-warm"
                    : "bg-paper-card border-ink/[0.08] hover:bg-white text-ink"
                }`}
                style={
                  isActive
                    ? { backgroundColor: style.activeBg, color: style.activeText }
                    : undefined
                }
              >
                {isActive && (
                  <motion.span
                    layoutId="menu-category-pill"
                    className="absolute inset-0 -z-10"
                    style={{ backgroundColor: style.activeBg }}
                    transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
                  />
                )}
                <Icon
                  weight="duotone"
                  className="w-4 h-4 shrink-0"
                  style={!isActive ? { color: style.dot } : undefined}
                />
                <span>
                  {cat.name} ({count})
                </span>
              </button>
            );
          })}
        </ScrollReveal>

        {/* Subcategories Filter Chips */}
        {availableSubCategories.length > 0 && (
          <ScrollReveal
            direction="up"
            delay={0.16}
            className="flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-ink/[0.07]"
          >
            <span className="text-xs font-semibold text-muted flex items-center gap-1 mr-1">
              <SlidersHorizontal weight="duotone" className="w-3.5 h-3.5 text-ink" />
              Nhóm:
            </span>
            <button
              type="button"
              onClick={() => setActiveSubCategory("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                activeSubCategory === "all"
                  ? "bg-[#2C6779] text-white border-[#2C6779]"
                  : "bg-paper-card text-ink border-ink/[0.08] hover:border-ink/20"
              }`}
            >
              Tất cả
            </button>
            {availableSubCategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setActiveSubCategory(sub)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                  activeSubCategory === sub
                    ? "bg-[#2C6779] text-white border-[#2C6779]"
                    : "bg-paper-card text-ink border-ink/[0.08] hover:border-ink/20"
                }`}
              >
                {sub}
              </button>
            ))}
          </ScrollReveal>
        )}
      </div>

      {/* Result stats */}
      <div className="flex items-center justify-between text-xs font-semibold text-muted px-1">
        <span>Hiển thị {filteredProducts.length} món</span>
        {searchQuery && (
          <span>Kết quả tìm kiếm cho: &ldquo;{searchQuery}&rdquo;</span>
        )}
      </div>

      {/* Products Grid */}
      <ProductGrid products={filteredProducts} />

      {/* Bottom Service Banner on Menu */}
      <ScrollReveal direction="up" delay={0.08} className="pt-4">
        <div className="sheen-surface bg-paper-card rounded-[32px] border border-ink/[0.07] soft-shadow-elevated overflow-hidden">
          <TramRibbon height="h-1.5" shimmer />
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-bold text-[#A1373B] uppercase tracking-wider">
                <Clock weight="duotone" className="w-4 h-4" />
                <span>Phục vụ mỗi tối 19:00 – 24:00</span>
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
                Bạn Cần Giao Tận Nơi Hoặc Đặt Món Trước?
              </h3>
              <p className="text-xs sm:text-sm text-ink/75 max-w-xl">
                Trạm nhận giao nhanh toàn thành phố Đà Lạt. Chọn món vào giỏ hàng hoặc liên hệ trực tiếp qua Zalo / Messenger để được phục vụ chu đáo nhất.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/hours"
                className="btn-tactile px-5 py-3 bg-paper hover:bg-paper-ink text-ink font-semibold text-xs sm:text-sm rounded-full border border-ink/[0.08]"
              >
                Xem 3 chi nhánh
              </Link>
              <Link
                href="/cart"
                className="btn-tactile sheen-surface px-5 py-3 bg-[#A1373B] hover:bg-[#7E2930] text-white font-semibold text-xs sm:text-sm rounded-full soft-shadow-warm flex items-center gap-1.5"
              >
                <span>Xem giỏ hàng</span>
                <ArrowRight weight="bold" className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
