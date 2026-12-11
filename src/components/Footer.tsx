import React from "react";
import Link from "next/link";
import {
  PhoneCall,
  Clock,
  MapPin,
  OrangeSlice,
  Drop,
  Cookie,
  ArrowRight,
} from "@phosphor-icons/react/dist/ssr";
import BrandIcon from "./BrandIcon";
import TramRibbon from "./TramRibbon";

export default function Footer() {
  return (
    <footer className="bg-ink text-paper mt-10">
      <TramRibbon height="h-1.5" shimmer />

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-9 pb-10 border-b border-white/10">
          {/* Col 1: Brand Info & Authentic Social Links */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/logo-sm.webp"
                alt="Trạm"
                width={44}
                height={44}
                loading="lazy"
                decoding="async"
                className="w-11 h-11 rounded-full ring-1 ring-white/20 object-cover"
              />
              <div>
                <span className="font-serif text-2xl font-semibold tracking-wide text-[#EC9D38] block leading-none">
                  Trạm
                </span>
                <span className="text-[11px] text-paper/65 font-medium mt-1 block">
                  19:00 – 24:00 mỗi tối · Đà Lạt
                </span>
              </div>
            </div>
            <p className="text-sm text-paper/80 leading-relaxed mb-5">
              &ldquo;Luôn tươi ngon vì sức khỏe&rdquo; — Trạm mang đến những ly trà trái cây tươi mát, sữa hạt dinh dưỡng nguyên chất và bánh nướng thơm lừng mỗi tối tại Đà Lạt.
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0941668405"}
                target="_blank"
                rel="noreferrer"
                className="btn-tactile inline-flex items-center gap-2 px-3.5 py-2 bg-white/10 hover:bg-white/15 border border-white/15 text-white rounded-full text-xs font-semibold"
              >
                <BrandIcon name="zalo" className="w-4 h-4" />
                <span>Zalo Trạm</span>
              </a>
              <a
                href={
                  process.env.NEXT_PUBLIC_MESSENGER_URL ||
                  "https://www.facebook.com/messages/t/115777478290228"
                }
                target="_blank"
                rel="noreferrer"
                className="btn-tactile inline-flex items-center gap-2 px-3.5 py-2 bg-white/10 hover:bg-white/15 border border-white/15 text-white rounded-full text-xs font-semibold"
              >
                <BrandIcon name="messenger" className="w-4 h-4" />
                <span>Messenger</span>
              </a>
              <a
                href={process.env.NEXT_PUBLIC_FACEBOOK_PAGE || "https://www.facebook.com/TramchanhDaLat"}
                target="_blank"
                rel="noreferrer"
                className="btn-tactile inline-flex items-center gap-2 px-3.5 py-2 bg-white/10 hover:bg-white/15 border border-white/15 text-white rounded-full text-xs font-semibold"
              >
                <BrandIcon name="facebook" className="w-4 h-4" />
                <span>Fanpage</span>
              </a>
            </div>
          </div>

          {/* Col 2: Store Hours & Real 3 Branches */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#EC9D38] mb-4 tracking-wide uppercase">
              Thời Gian & Chi Nhánh
            </h3>
            <ul className="space-y-3.5 text-sm text-paper/85">
              <li className="flex items-start gap-2.5">
                <Clock weight="duotone" className="w-4 h-4 text-[#EC9D38] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Mở cửa hàng ngày:</div>
                  <div className="text-[#EC9D38] font-bold">19:00 — 24:00 (Thứ 2 → Chủ Nhật)</div>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <PhoneCall weight="duotone" className="w-4 h-4 text-[#EC9D38] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Hotline / Đặt hàng:</div>
                  <a
                    href="tel:0941668405"
                    className="text-[#EC9D38] font-bold hover:underline"
                  >
                    0941 668 405
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin weight="duotone" className="w-4 h-4 text-[#EC9D38] shrink-0 mt-0.5" />
                <div className="text-xs space-y-1.5 text-paper/85">
                  <div className="font-bold text-sm text-paper">3 Chi nhánh tại Đà Lạt:</div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#EC9D38] shrink-0" />
                    <span><strong>Trạm Chanh:</strong> 09 Hải Thượng, Phường Cam Ly</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#2C6779] shrink-0" />
                    <span><strong>Trạm Sữa:</strong> 44 Yersin, Phường Xuân Hương</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#A1373B] shrink-0" />
                    <span><strong>Trạm Bánh:</strong> 46 Yersin, Phường Xuân Hương</span>
                  </div>
                </div>
              </li>
            </ul>
          </div>

          {/* Col 3: Quick Links */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#EC9D38] mb-4 tracking-wide uppercase">
              Danh Mục Món
            </h3>
            <ul className="space-y-3 text-sm text-paper/85">
              <li>
                <Link
                  href="/menu?category=Trạm Chanh"
                  className="inline-flex items-center gap-2 hover:text-[#EC9D38] transition-colors"
                >
                  <OrangeSlice weight="duotone" className="w-4 h-4 text-[#EC9D38] shrink-0" />
                  <span>Trạm Chanh — Trà Trái Cây & Bánh Lăn</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/menu?category=Trạm Sữa"
                  className="inline-flex items-center gap-2 hover:text-[#EC9D38] transition-colors"
                >
                  <Drop weight="duotone" className="w-4 h-4 text-[#63B1C8] shrink-0" />
                  <span>Trạm Sữa — Sữa Hạt & Bánh Tam Giác</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/menu?category=Trạm Bánh"
                  className="inline-flex items-center gap-2 hover:text-[#EC9D38] transition-colors"
                >
                  <Cookie weight="duotone" className="w-4 h-4 text-[#E37C80] shrink-0" />
                  <span>Trạm Bánh — Cà Phê, Bơ Coco & Waffle</span>
                </Link>
              </li>
              <li className="pt-2">
                <Link
                  href="/cart"
                  className="inline-flex items-center gap-1.5 text-[#EC9D38] font-bold hover:underline"
                >
                  <span>Xem giỏ hàng & Đặt giao nhanh</span>
                  <ArrowRight weight="bold" className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-paper/60 gap-3">
          <div>
            © {new Date().getFullYear()} Trạm — Luôn tươi ngon vì sức khỏe.
          </div>
          <div className="flex gap-5 font-medium">
            <Link href="/hours" className="hover:text-paper transition-colors">Giờ Mở Cửa</Link>
            <Link href="/contact" className="hover:text-paper transition-colors">Liên Hệ</Link>
            <Link href="/admin" className="hover:text-paper transition-colors">Quản Trị</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
