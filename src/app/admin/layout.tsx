"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  SquaresFour,
  ClipboardText,
  Coffee,
  Robot,
  Bank,
  BellRinging,
  ArrowLeft,
  List,
  X,
  SignOut,
} from "@phosphor-icons/react/dist/ssr";
import TramRibbon from "@/components/TramRibbon";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const navItems = [
    { label: "Tổng Quan", href: "/admin", icon: SquaresFour },
    { label: "Quản Lý Đơn Hàng", href: "/admin/orders", icon: ClipboardText },
    { label: "Quản Lý Món Ăn", href: "/admin/products", icon: Coffee },
    { label: "Tài Khoản Thanh Toán", href: "/admin/payment", icon: Bank },
    { label: "Báo Đơn Telegram", href: "/admin/notifications", icon: BellRinging },
    { label: "Huấn Luyện AI", href: "/admin/ai", icon: Robot },
  ];

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch (e) {
      window.location.href = "/admin/login";
    }
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col md:flex-row">
      {/* Mobile Topbar */}
      <div className="md:hidden bg-ink text-white px-4 py-3 flex items-center justify-between border-b-2 border-ink">
        <div className="flex items-center gap-2.5">
          <img src="/logo-sm.webp" alt="Trạm" width={32} height={32} decoding="async" className="w-8 h-8 rounded-lg object-cover" />
          <span className="font-serif font-semibold text-[#EC9D38] tracking-wide text-lg">
            TRẠM ADMIN
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? "Đóng menu quản trị" : "Mở menu quản trị"}
          className="p-1.5 text-white hover:text-[#EC9D38]"
        >
          {sidebarOpen ? (
            <X weight="bold" className="w-6 h-6" />
          ) : (
            <List weight="bold" className="w-6 h-6" />
          )}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-ink text-white z-40 flex flex-col justify-between p-5 border-r-2 border-ink transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="/logo-sm.webp"
                alt="Logo Trạm"
                width={40}
                height={40}
                decoding="async"
                className="w-10 h-10 rounded-xl border border-[#EC9D38] object-cover"
              />
              <div>
                <div className="font-serif font-semibold text-[#EC9D38] tracking-wide text-xl leading-none">
                  TRẠM CMS
                </div>
                <div className="text-[10px] text-white/65 font-medium mt-1">
                  Hệ thống Quản trị & Bán hàng
                </div>
              </div>
            </div>
            <TramRibbon height="h-1" />
          </div>

          <div className="flex items-center gap-2 px-3 py-2 bg-white/5 rounded-xl border border-white/10 text-xs">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-white/90 font-semibold">Admin: Đang trực tuyến</span>
          </div>

          <nav className="space-y-1.5" aria-label="Menu quản trị">
            {navItems.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                    active
                      ? "bg-[#EC9D38] text-ink shadow-sm"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon weight="duotone" className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-2">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold text-white/75 hover:text-[#EC9D38] transition-colors py-2 px-3 rounded-lg hover:bg-white/5"
          >
            <ArrowLeft weight="bold" className="w-4 h-4" />
            <span>Về Trang Bán Hàng</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-xs font-bold text-red-300 hover:text-red-200 transition-colors py-2 px-3 rounded-lg hover:bg-red-500/10"
          >
            <SignOut weight="duotone" className="w-4 h-4" />
            <span>Đăng Xuất Admin</span>
          </button>

          <div className="text-[10px] text-white/40 px-3 pt-1">
            Trạm — Đà Lạt • v1.0 Fullstack
          </div>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-8 max-w-7xl overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
