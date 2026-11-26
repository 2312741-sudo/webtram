import React from "react";
import Link from "next/link";
import {
  Clock,
  MapPin,
  PhoneCall,
  Coffee,
  ArrowRight,
  ArrowUpRight,
} from "@phosphor-icons/react/dist/ssr";
import ScrollReveal from "@/components/ScrollReveal";
import BrandIcon from "@/components/BrandIcon";
import TramRibbon from "@/components/TramRibbon";

export const metadata = {
  title: "Giờ Mở Cửa & Địa Điểm | Trạm Đà Lạt",
  description: "Thời gian phục vụ và địa chỉ 3 chi nhánh của Trạm tại thành phố Đà Lạt.",
};

export default function HoursPage() {
  const branches = [
    {
      name: "TRẠM CHANH",
      address: "09 Hải Thượng, Phường Cam Ly, TP. Đà Lạt",
      color: "#EC9D38",
      soft: "#FDF4E3",
      text: "#9A6112",
      mapsUrl: "https://maps.google.com/?q=09+Hai+Thuong+Da+Lat",
    },
    {
      name: "TRẠM SỮA",
      address: "44 Yersin, Phường Xuân Hương, TP. Đà Lạt",
      color: "#2C6779",
      soft: "#E8F1F4",
      text: "#1E4B59",
      mapsUrl: "https://maps.google.com/?q=44+Yersin+Da+Lat",
    },
    {
      name: "TRẠM BÁNH",
      address: "46 Yersin, Phường Xuân Hương, TP. Đà Lạt",
      color: "#A1373B",
      soft: "#FAECEC",
      text: "#7E2930",
      mapsUrl: "https://maps.google.com/?q=46+Yersin+Da+Lat",
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 space-y-12">
      {/* Header */}
      <ScrollReveal direction="up" className="text-center max-w-xl mx-auto space-y-2.5">
        <span className="text-xs font-bold text-[#A1373B] uppercase tracking-widest block">
          Trạm Đà Lạt
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-ink">
          Thời Gian Mở Cửa
        </h1>
        <p className="text-sm text-ink/75">
          Chúng tôi mở cửa đón bạn mỗi tối với không gian ấm cúng và hương vị ngọt lành.
        </p>
      </ScrollReveal>

      {/* Main Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Schedule Card */}
        <ScrollReveal direction="right" delay={0.08} className="h-full">
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden h-full flex flex-col">
            <TramRibbon height="h-1.5" />
            <div className="p-6 sm:p-8 space-y-6 flex-1">
              <div className="flex items-center gap-3.5 pb-4 border-b border-ink/15">
                <div className="w-12 h-12 rounded-2xl bg-[#FDF4E3] border-2 border-ink flex items-center justify-center text-ink">
                  <Clock weight="duotone" className="w-6 h-6 text-[#A1373B]" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink uppercase">
                    Khung Giờ Phục Vụ
                  </h2>
                  <span className="text-xs font-bold text-[#2C6779]">
                    Mở cửa 7 ngày trong tuần
                  </span>
                </div>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between items-center p-4 bg-[#FDF4E3] rounded-2xl border-2 border-ink shadow-[0_2px_0_#181C1F]">
                  <span className="font-bold text-ink text-base">Thứ 2 → Chủ Nhật:</span>
                  <span className="font-bold text-[#A1373B] font-serif text-xl">
                    19:00 → 24:00
                  </span>
                </div>

                <div className="flex justify-between items-center p-3.5 bg-paper rounded-xl border border-ink/15">
                  <span className="font-bold text-ink">Ngày Lễ & Tết:</span>
                  <span className="font-bold text-[#2C6779] font-serif text-base">
                    Phục vụ bình thường
                  </span>
                </div>
              </div>

              <div className="text-xs text-muted leading-relaxed pt-2">
                <em>
                  * Có thể điều chỉnh theo ngày lễ — cập nhật trên trang chủ và fanpage của Trạm.
                </em>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Location & Delivery Card */}
        <ScrollReveal direction="left" delay={0.12} className="h-full">
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden h-full flex flex-col">
            <TramRibbon height="h-1.5" />
            <div className="p-6 sm:p-8 space-y-6 flex flex-col justify-between flex-1">
              <div className="space-y-5">
                <div className="flex items-center gap-3.5 pb-4 border-b border-ink/15">
                  <div className="w-12 h-12 rounded-2xl bg-[#E8F1F4] border-2 border-ink flex items-center justify-center">
                    <MapPin weight="duotone" className="w-6 h-6 text-[#2C6779]" />
                  </div>
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-ink uppercase">
                      Hệ Thống Chi Nhánh
                    </h2>
                    <span className="text-xs font-bold text-muted">
                      Thành phố Đà Lạt, Lâm Đồng
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {branches.map((b) => (
                    <div
                      key={b.name}
                      className="p-3.5 bg-paper rounded-2xl border border-ink/15 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <span
                          className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md"
                          style={{ backgroundColor: b.soft, color: b.text }}
                        >
                          {b.name}
                        </span>
                        <p className="text-xs font-semibold text-ink pt-1 flex items-start gap-1.5">
                          <MapPin
                            weight="duotone"
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{ color: b.color }}
                          />
                          <span>{b.address}</span>
                        </p>
                      </div>
                      <a
                        href={b.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Chỉ đường tới ${b.name}`}
                        className="btn-tactile shrink-0 p-2 rounded-xl bg-paper-card border border-ink/20 hover:border-ink flex items-center gap-1"
                        title="Mở Google Maps"
                      >
                        <BrandIcon name="google-maps" className="w-4 h-4" />
                        <ArrowUpRight weight="bold" className="w-3 h-3 text-muted" />
                      </a>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-paper border border-ink/10">
                    <PhoneCall weight="duotone" className="w-4 h-4 text-[#2C6779] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-xs text-ink">Hotline / Zalo:</div>
                      <a
                        href="tel:0941668405"
                        className="text-[#A1373B] font-bold text-sm hover:underline"
                      >
                        0941 668 405
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-paper border border-ink/10">
                    <Coffee weight="duotone" className="w-4 h-4 text-[#EC9D38] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-xs text-ink">Dịch vụ:</div>
                      <div className="text-muted text-xs">
                        Tại chỗ, mang về & giao tận nơi.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/menu"
                  className="btn-tactile w-full py-3.5 bg-[#A1373B] hover:bg-[#7E2930] text-white font-bold text-xs uppercase tracking-wider rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2"
                >
                  <span>Xem thực đơn & Đặt giao tận nơi</span>
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
