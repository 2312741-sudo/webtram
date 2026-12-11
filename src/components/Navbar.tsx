"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  ShoppingBagOpen,
  List,
  X,
  ShieldCheck,
  Moped,
  PhoneCall,
} from "@phosphor-icons/react/dist/ssr";
import { useCartStore } from "@/store/useCartStore";
import LiveShopStatus from "./LiveShopStatus";
import TramRibbon from "./TramRibbon";

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { toggleCart, getTotalCount } = useCartStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalCount = mounted ? getTotalCount() : 0;

  const navLinks = [
    { label: "Trang chủ", href: "/" },
    { label: "Thực đơn", href: "/menu" },
    { label: "Giờ mở cửa", href: "/hours" },
    { label: "Liên hệ", href: "/contact" },
  ];

  const isActive = (href: string) => {
    if (href === "/" && pathname !== "/") return false;
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 gpu-layer">
      {/* Signature 3-Color Diagonal Crown Stripe */}
      <TramRibbon height="h-1.5" shimmer />

      {/* Top Utility Announcement Bar */}
      <div className="bg-ink/95 text-paper px-4 py-1.5 border-b border-white/10 text-xs font-medium">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
          <LiveShopStatus />

          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <a
              href="tel:0941668405"
              className="hidden md:inline-flex items-center gap-1.5 text-[#EC9D38] hover:text-white transition-colors"
            >
              <Moped weight="duotone" className="w-3.5 h-3.5" />
              <span>Giao nhanh toàn Đà Lạt</span>
              <span className="text-white/30" aria-hidden="true">•</span>
              <PhoneCall weight="bold" className="w-3 h-3" />
              <span>0941 668 405</span>
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-paper/75 hover:text-[#EC9D38] transition-colors py-0.5 px-2.5 rounded-full hover:bg-white/10"
              title="Khu vực Quản trị Hệ Thống"
            >
              <ShieldCheck weight="duotone" className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mẫu A Floating Frosted-Mist Pill Navbar */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-3 pb-2">
        <div className="flex items-center justify-between rounded-full glass-mist px-4 sm:px-6 h-[64px] gap-4">
          {/* Brand Logo & Wordmark */}
          <Link href="/" className="flex items-center gap-3 group">
            <img
              src="/logo-sm.webp"
              alt="Logo Trạm"
              width={42}
              height={42}
              decoding="async"
              className="w-10 h-10 rounded-full ring-1 ring-ink/10 object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
            <div className="flex flex-col">
              <span className="font-serif text-xl sm:text-2xl font-semibold text-ink tracking-tight group-hover:text-[#A1373B] transition-colors leading-none">
                Trạm
              </span>
              <span className="text-[11px] font-medium text-muted tracking-wide mt-0.5 hidden sm:block">
                Luôn tươi ngon vì sức khỏe
              </span>
            </div>
          </Link>

          {/* Desktop Soft Pill Nav Links */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Điều hướng chính">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative px-4 py-2 rounded-full text-xs lg:text-sm font-medium transition-colors ${
                    active ? "text-[#A1373B]" : "text-ink/75 hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 -z-10 rounded-full bg-[#A1373B]/10"
                      transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                    />
                  )}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleCart}
              className="btn-tactile sheen-surface relative flex items-center justify-center gap-2 bg-ink hover:bg-ink-soft text-paper-card font-semibold px-4 sm:px-5 py-2.5 rounded-full soft-shadow-warm"
              aria-label="Xem giỏ hàng"
            >
              <ShoppingBagOpen weight="duotone" className="w-4 h-4 text-[#EC9D38]" />
              <span className="hidden sm:inline text-xs font-semibold">
                Giỏ hàng
              </span>
              {totalCount > 0 && (
                <motion.span
                  key={totalCount}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="bg-[#EC9D38] text-ink text-[11px] font-bold min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center"
                >
                  {totalCount}
                </motion.span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2.5 text-ink border border-ink/10 rounded-full bg-paper-card/90 soft-shadow-warm"
              aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X weight="bold" className="w-4 h-4" />
              ) : (
                <List weight="bold" className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Floating Mist Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-2.5 rounded-[28px] glass-mist p-4 soft-shadow-elevated space-y-1.5">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-3 rounded-full font-semibold text-sm transition-colors ${
                  isActive(link.href)
                    ? "bg-[#A1373B]/10 text-[#A1373B]"
                    : "text-ink/85 hover:bg-ink/5"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-ink/[0.08]">
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 px-4 font-semibold text-xs text-ink border border-ink/10 rounded-full hover:bg-ink/5 bg-paper-card flex items-center justify-center gap-2"
              >
                <ShieldCheck weight="duotone" className="w-4 h-4 text-[#2C6779]" />
                <span>Khu vực Quản trị Admin</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
