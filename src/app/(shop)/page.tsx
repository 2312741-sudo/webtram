import React from "react";
import Link from "next/link";
import { ArrowRight, Star } from "@phosphor-icons/react/dist/ssr";
import { db } from "@/lib/db";
import ProductGrid from "@/components/ProductGrid";
import HeroEntrance from "@/components/HeroEntrance";
import HeroShowcase from "@/components/HeroShowcase";
import MarqueeBanner from "@/components/MarqueeBanner";
import StationChapters from "@/components/StationChapters";
import WordHighlightBand from "@/components/WordHighlightBand";
import BranchShowcase from "@/components/BranchShowcase";
import ScrollReveal from "@/components/ScrollReveal";
import { DEFAULT_PRODUCTS } from "@/lib/defaultData";

export const revalidate = 60;

async function getFeaturedProducts() {
  try {
    const prods = await db.product.findMany({
      where: {
        isAvailable: true,
        isFeatured: true,
      },
      take: 8,
    });
    if (prods && prods.length > 0) return prods;
  } catch (e) {
    console.warn("Could not query DB on HomePage, falling back to default:", e);
  }
  return DEFAULT_PRODUCTS.filter((p) => p.isFeatured).slice(0, 8);
}

export default async function HomePage() {
  const featuredProducts = await getFeaturedProducts();

  const testimonials = [
    {
      quote:
        "Trà chanh ở Trạm thơm đậm mùi ô long tự nhiên chứ không phải siro hương liệu. Uống ngụm đầu tiên là thấy vị chua ngọt thanh mát cực kỳ khác biệt!",
      author: "Bảo Trâm",
      role: "Du khách TP. Hồ Chí Minh",
      rating: 5,
      favorite: "Trà Chanh Olong",
      tagBg: "#FDF4E3",
      tagText: "#9A6112",
      accentBar: "#EC9D38",
    },
    {
      quote:
        "Thời tiết Đà Lạt tối se lạnh 17-18 độ, ngồi quây quần cùng bạn bè uống ly sữa đậu nành nóng hổi kèm bánh lăn nướng thì không còn gì bằng.",
      author: "Minh Tuấn",
      role: "Khách quen tại Đà Lạt",
      rating: 5,
      favorite: "Sữa Đậu Nành & Bánh Lăn",
      tagBg: "#E8F1F4",
      tagText: "#1E4B59",
      accentBar: "#2C6779",
    },
    {
      quote:
        "Món Bơ Coco cốt dừa siêu đỉnh! Bơ sáp dẻo béo ngậy, dừa nạo giòn rụm, đặt giao tới khách sạn vẫn giữ được độ tươi mát tuyệt đối.",
      author: "Thùy Dung",
      role: "Food Reviewer Hà Nội",
      rating: 5,
      favorite: "Bơ Coco Cốt Dừa",
      tagBg: "#FAECEC",
      tagText: "#7E2930",
      accentBar: "#A1373B",
    },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* 1. HERO SECTION */}
      <section className="relative pt-8 pb-4 md:py-14">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <HeroEntrance />
            </div>
            <div className="lg:col-span-5">
              <HeroShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* 2. BRAND MARQUEE TICKER */}
      <MarqueeBanner />

      {/* 3. DEALT MOMENT #1: STICKY SCROLL-SCRUBBED 3-STATION STORY */}
      <StationChapters />

      {/* 4. FEATURED PRODUCTS GRID */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8" aria-labelledby="featured-heading">
        <ScrollReveal
          direction="up"
          className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4"
        >
          <div>
            <span className="text-xs font-bold text-[#A1373B] uppercase tracking-widest block mb-1.5">
              Tuyển chọn đặc biệt
            </span>
            <h2 id="featured-heading" className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
              Món Được Yêu Thích Nhất
            </h2>
          </div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#A1373B] hover:text-[#7E2930] hover:underline underline-offset-4 group"
          >
            <span>Xem tất cả thực đơn</span>
            <ArrowRight weight="bold" className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </ScrollReveal>

        <ProductGrid products={featuredProducts as any} />
      </section>

      {/* 5. DEALT MOMENT #2: WORD-HIGHLIGHT BRAND PHILOSOPHY BAND */}
      <WordHighlightBand />

      {/* 6. 3 PHYSICAL BRANCHES INTERACTIVE SHOWCASE */}
      <BranchShowcase />

      {/* 7. CUSTOMER TESTIMONIALS */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8" aria-labelledby="testimonials-heading">
        <ScrollReveal direction="up" className="max-w-2xl mb-9 space-y-2">
          <span className="text-xs font-bold text-[#2C6779] uppercase tracking-widest block">
            Đánh giá từ khách quen
          </span>
          <h2 id="testimonials-heading" className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Khách Hàng Nói Gì Về Trạm?
          </h2>
          <p className="text-sm text-ink/75">
            Hàng ngàn lượt ghé thăm và yêu mến mỗi tháng tại phố núi Đà Lạt.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, idx) => (
            <ScrollReveal
              key={t.author}
              delay={idx * 0.1}
              direction="up"
              className="h-full"
            >
              <article className="relative bg-paper-card rounded-2xl p-6 border border-ink/20 shadow-tram-card flex flex-col justify-between h-full overflow-hidden">
                <span
                  className="absolute top-0 left-0 right-0 h-1"
                  style={{ backgroundColor: t.accentBar }}
                  aria-hidden="true"
                />
                <div className="space-y-3.5 pt-1">
                  <div className="flex items-center gap-1" aria-label={`Đánh giá ${t.rating} sao`}>
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} weight="fill" className="w-4 h-4 text-[#EC9D38]" />
                    ))}
                  </div>

                  <p className="text-sm text-ink/85 leading-relaxed italic">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-ink/10 mt-5 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif font-semibold text-ink text-sm">
                      {t.author}
                    </h3>
                    <span className="text-[11px] font-medium text-muted">
                      {t.role}
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-bold px-2.5 py-1 rounded-md shrink-0"
                    style={{ backgroundColor: t.tagBg, color: t.tagText }}
                  >
                    {t.favorite}
                  </span>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </section>
    </div>
  );
}
