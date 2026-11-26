"use client";

import React, { useState } from "react";
import {
  PhoneCall,
  EnvelopeSimple,
  MapPin,
  PaperPlaneTilt,
  CheckCircle,
  ArrowUpRight,
} from "@phosphor-icons/react/dist/ssr";
import BrandIcon from "@/components/BrandIcon";
import TramRibbon from "@/components/TramRibbon";

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [formData, setFormData] = useState({ name: "", phone: "", message: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setFormData({ name: "", phone: "", message: "" });
    }, 4000);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-2.5">
        <span className="text-xs font-bold text-[#A1373B] uppercase tracking-widest block">
          Kết nối với Trạm
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-ink">
          Liên Hệ & Góp Ý
        </h1>
        <p className="text-sm text-ink/75">
          Mỗi ý kiến đóng góp từ bạn là niềm vui và động lực để Trạm hoàn thiện chất lượng phục vụ mỗi ngày.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Info Col (5 cols) — Petrol Teal #2C6779 Showcase */}
        <div className="md:col-span-5 bg-[#2C6779] text-white rounded-3xl overflow-hidden shadow-tram border-2 border-ink">
          <TramRibbon height="h-1.5" />
          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#EC9D38] uppercase mb-2">
                Trạm Đà Lạt
              </h2>
              <p className="text-xs text-white/85 leading-relaxed">
                Trà trái cây tự nhiên, sữa hạt dinh dưỡng nguyên chất & bánh nướng hảo hạng mỗi tối 19:00 – 24:00.
              </p>
            </div>

            <div className="space-y-4 text-sm text-white/95">
              <div className="flex items-start gap-3">
                <PhoneCall weight="duotone" className="w-5 h-5 text-[#EC9D38] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-white/70">Hotline đặt hàng & phản hồi:</div>
                  <a
                    href="tel:0941668405"
                    className="font-bold text-base text-[#EC9D38] hover:underline"
                  >
                    0941 668 405
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin weight="duotone" className="w-5 h-5 text-[#EC9D38] shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="text-white/70">3 Chi nhánh tại Đà Lạt:</div>
                  <div className="font-semibold">• 09 Hải Thượng, Cam Ly (Trạm Chanh)</div>
                  <div className="font-semibold">• 44 Yersin, Xuân Hương (Trạm Sữa)</div>
                  <div className="font-semibold">• 46 Yersin, Xuân Hương (Trạm Bánh)</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <EnvelopeSimple weight="duotone" className="w-5 h-5 text-[#EC9D38] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-white/70">Email:</div>
                  <div className="font-semibold text-sm">tramchanhdalat@gmail.com</div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 space-y-2.5">
              <div className="text-xs font-bold text-white/80">Kênh nhắn tin trực tiếp:</div>
              <div className="flex flex-col gap-2.5">
                <a
                  href={process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0941668405"}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-tactile py-2.5 px-4 bg-white text-ink rounded-xl border border-ink/20 text-xs font-bold uppercase tracking-wider flex items-center justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <BrandIcon name="zalo" className="w-4 h-4" />
                    <span>Nhắn tin qua Zalo</span>
                  </span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5 text-muted" />
                </a>

                <a
                  href={
                    process.env.NEXT_PUBLIC_MESSENGER_URL ||
                    "https://www.facebook.com/messages/t/115777478290228"
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="btn-tactile py-2.5 px-4 bg-white text-ink rounded-xl border border-ink/20 text-xs font-bold uppercase tracking-wider flex items-center justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <BrandIcon name="messenger" className="w-4 h-4" />
                    <span>Chat Facebook Messenger</span>
                  </span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5 text-muted" />
                </a>

                <a
                  href={process.env.NEXT_PUBLIC_FACEBOOK_PAGE || "https://www.facebook.com/TramchanhDaLat"}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-tactile py-2.5 px-4 bg-white text-ink rounded-xl border border-ink/20 text-xs font-bold uppercase tracking-wider flex items-center justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <BrandIcon name="facebook" className="w-4 h-4" />
                    <span>Xem Trang Fanpage Trạm</span>
                  </span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5 text-muted" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Form Col (7 cols) */}
        <div className="md:col-span-7 bg-paper-card rounded-3xl p-6 sm:p-8 border-2 border-ink shadow-tram-card space-y-6">
          <h2 className="font-serif text-xl font-semibold text-ink uppercase border-b border-ink/15 pb-3">
            Gửi Tin Nhắn / Đóng Góp Ý Kiến
          </h2>

          {sent ? (
            <div className="p-8 text-center bg-[#FDF4E3] rounded-2xl border-2 border-ink space-y-3">
              <CheckCircle weight="duotone" className="w-12 h-12 text-[#2C6779] mx-auto" />
              <h3 className="font-serif text-xl font-semibold text-ink">
                Cảm ơn bạn đã gửi ý kiến!
              </h3>
              <p className="text-xs text-ink/80">
                Đội ngũ Trạm đã ghi nhận phản hồi của bạn và sẽ phản hồi sớm nhất có thể.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                  Tên của bạn <span className="text-[#A1373B]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nhập tên của bạn"
                  className="w-full px-4 py-2.5 rounded-xl bg-paper border-2 border-ink/25 focus:border-ink focus:bg-white text-sm font-semibold text-ink outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                  Số điện thoại <span className="text-[#A1373B]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Nhập số điện thoại"
                  className="w-full px-4 py-2.5 rounded-xl bg-paper border-2 border-ink/25 focus:border-ink focus:bg-white text-sm font-semibold text-ink outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                  Nội dung tin nhắn / góp ý <span className="text-[#A1373B]">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Bạn muốn nhắn nhủ điều gì với Trạm..."
                  className="w-full px-4 py-2.5 rounded-xl bg-paper border-2 border-ink/25 focus:border-ink focus:bg-white text-sm font-semibold text-ink outline-none resize-none transition-colors"
                />
              </div>

              <button
                type="submit"
                className="btn-tactile w-full py-3.5 bg-[#A1373B] hover:bg-[#7E2930] text-white font-bold text-xs uppercase tracking-wider rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2"
              >
                <PaperPlaneTilt weight="duotone" className="w-4 h-4" />
                <span>Gửi phản hồi ngay</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
