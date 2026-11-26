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
    { label: "TRANG CHỦ", href: "/" },
    { label: "THỰC ĐƠN", href: "/menu" },
    { label: "GIỜ MỞ CỬA", href: "/hours" },
    { label: "LIÊN HỆ", href: "/contact" },
  ];

  const isActive = (href: string) => {
    if (href === "/" && pathname !== "/") return false;
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 gpu-layer">
      {/* Top Utility Announcement Bar */}
      <div className="bg-ink text-paper px-4 py-1.5 border-b border-white/10 text-xs font-medium">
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
              className="inline-flex items-center gap-1 text-paper/75 hover:text-[#EC9D38] transition-colors py-0.5 px-2 rounded-md hover:bg-white/10"
              title="Khu vực Quản trị Hệ Thống"
            >
              <ShieldCheck weight="duotone" className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Opaque Paper Navbar */}
      <div className="bg-paper border-b border-ink/20">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex items-center justify-between h-[72px] gap-4">
            {/* Brand Logo & Wordmark */}
            <Link href="/" className="flex items-center gap-3 group">
              <img
                src="/logo-sm.webp"
                alt="Logo Trạm"
                width={44}
                height={44}
                decoding="async"
                className="w-11 h-11 rounded-xl border-2 border-ink object-cover shadow-xs transition-transform duration-200 group-hover:scale-[1.04]"
              />
              <div className="flex flex-col">
                <span className="font-serif text-2xl font-bold text-ink tracking-tight uppercase group-hover:text-[#A1373B] transition-colors leading-none">
                  Trạm
                </span>
                <span className="text-[11px] font-semibold text-muted tracking-wide mt-1 hidden sm:block">
                  Luôn tươi ngon vì sức khỏe
                </span>
              </div>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-7 lg:gap-9" aria-label="Điều hướng chính">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`nav-link-line text-xs font-bold tracking-wider transition-colors relative py-2 uppercase ${
                      active ? "text-[#A1373B]" : "text-ink hover:text-[#A1373B]"
                    }`}
                  >
                    {link.label}
                    {active && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute bottom-0 left-0 w-full h-[2.5px] bg-[#A1373B] rounded-full"
                        transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleCart}
                className="btn-tactile relative flex items-center justify-center gap-2 bg-[#EC9D38] hover:bg-[#D1821F] border-2 border-ink text-ink font-bold px-4 py-2 rounded-xl shadow-[0_3px_0_#181C1F]"
                aria-label="Xem giỏ hàng"
              >
                <ShoppingBagOpen weight="duotone" className="w-4 h-4 text-ink" />
                <span className="hidden sm:inline text-xs font-bold uppercase tracking-wide">
                  Giỏ hàng
                </span>
                {totalCount > 0 && (
                  <motion.span
                    key={totalCount}
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute -top-2 -right-2 bg-[#A1373B] text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-paper shadow-xs"
                  >
                    {totalCount}
                  </motion.span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-ink border-2 border-ink rounded-xl bg-paper-card"
                aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <X weight="bold" className="w-5 h-5" />
                ) : (
                  <List weight="bold" className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <TramRibbon height="h-[3px]" />

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-ink/15 bg-paper px-5 py-5 shadow-lg space-y-2.5">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-3 rounded-xl font-bold text-sm tracking-wide transition-colors ${
                  isActive(link.href)
                    ? "bg-[#A1373B] text-white"
                    : "text-ink hover:bg-ink/5"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-ink/15">
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 px-4 font-bold text-xs text-ink border border-ink/25 rounded-xl hover:bg-ink/5 bg-paper-card flex items-center justify-center gap-2"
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
