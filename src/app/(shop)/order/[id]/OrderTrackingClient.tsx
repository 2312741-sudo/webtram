"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  QrCode,
  Copy,
  Check,
  PhoneCall,
  ArrowLeft,
  SealCheck,
} from "@phosphor-icons/react/dist/ssr";
import confetti from "canvas-confetti";
import { formatVND, ORDER_STATUS_MAP } from "@/lib/utils";
import {
  DEFAULT_PAYMENT_SETTINGS,
  type PaymentSettings,
} from "@/lib/paymentShared";
import { formatTransferContent } from "@/lib/vietqr";
import BrandIcon from "@/components/BrandIcon";
import TramRibbon from "@/components/TramRibbon";

interface OrderTrackingClientProps {
  order: any;
  vietQrUrl: string;
  paymentSettings?: PaymentSettings;
}

export default function OrderTrackingClient({
  order,
  vietQrUrl,
  paymentSettings = DEFAULT_PAYMENT_SETTINGS,
}: OrderTrackingClientProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      confetti({
        particleCount: 75,
        spread: 65,
        origin: { y: 0.55 },
        colors: ["#A1373B", "#EC9D38", "#2C6779", "#181C1F", "#F6F0E4"],
      });
    } catch (e) {
      // ignore
    }
  }, []);

  const statusInfo = ORDER_STATUS_MAP[order.status] || {
    label: order.status,
    color: "text-ink",
    bg: "bg-ink/10 border-ink/20",
  };

  const steps = [
    { key: "PENDING", label: "Tiếp nhận đơn" },
    { key: "CONFIRMED", label: "Đã xác nhận" },
    { key: "PREPARING", label: "Đang pha chế" },
    { key: "DELIVERING", label: "Đang giao hàng" },
    { key: "COMPLETED", label: "Hoàn tất" },
  ];

  const currentStepIndex = steps.findIndex((s) => s.key === order.status);

  const transferContent = formatTransferContent(
    order.orderCode,
    paymentSettings.transferPrefix
  );

  const copyField = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:text-[#A1373B] transition-colors"
        >
          <ArrowLeft weight="bold" className="w-4 h-4" />
          <span>Tiếp tục xem thực đơn</span>
        </Link>
        <span className="text-xs font-semibold text-muted">
          Ngày đặt: {new Date(order.createdAt).toLocaleString("vi-VN")}
        </span>
      </div>

      {/* Main Order Card */}
      <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram overflow-hidden">
        <TramRibbon height="h-1.5" />

        {/* Banner Status */}
        <div className="bg-[#FDF4E3] p-6 border-b border-ink/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#A1373B] tracking-wider">
              <SealCheck weight="duotone" className="w-4 h-4 text-[#2C6779]" />
              <span>Đơn Hàng Trạm Đà Lạt</span>
            </div>
            <div className="font-serif text-3xl font-semibold text-ink tracking-tight mt-0.5">
              #{order.orderCode}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider ${statusInfo.bg} ${statusInfo.color}`}
            >
              {statusInfo.label}
            </span>
            {order.isPaid ? (
              <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-[#2D8A56]/50 bg-[#E7F5EC] text-[#1B5E3A] text-xs font-bold uppercase">
                <Check weight="bold" className="w-3.5 h-3.5" />
                <span>Đã thanh toán</span>
              </span>
            ) : (
              <span className="px-3.5 py-1.5 rounded-xl border border-[#EC9D38]/60 bg-[#FDF4E3] text-[#8C520D] text-xs font-bold uppercase">
                Chờ thanh toán
              </span>
            )}
          </div>
        </div>

        {/* Stepper Status Progress */}
        <div className="p-6 border-b border-ink/15 bg-paper">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            {steps.map((step, idx) => {
              const isPastOrCurrent =
                currentStepIndex >= 0 && idx <= currentStepIndex;
              const isCurrent = idx === currentStepIndex;

              return (
                <div
                  key={step.key}
                  className={`p-3 rounded-xl border transition-colors ${
                    isCurrent
                      ? "bg-[#A1373B] text-white border-ink shadow-xs font-bold"
                      : isPastOrCurrent
                      ? "bg-paper-card text-ink border-ink/40 font-bold"
                      : "bg-paper-card/50 text-muted border-dashed border-ink/20 font-medium"
                  }`}
                >
                  <div className="text-[11px] mb-0.5 opacity-85">
                    {isCurrent ? "Đang xử lý" : `Bước ${idx + 1}`}
                  </div>
                  <div className="text-xs leading-tight">{step.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Body content */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-7 space-y-6">
            <div className="space-y-2">
              <h3 className="font-serif text-base font-semibold text-ink uppercase">
                Thông tin người nhận
              </h3>
              <div className="bg-paper rounded-2xl p-4 border border-ink/15 text-sm space-y-1.5 text-ink">
                <div>
                  <strong>Họ tên:</strong> {order.customerName}
                </div>
                <div>
                  <strong>Điện thoại:</strong>{" "}
                  <a href={`tel:${order.phone}`} className="text-[#A1373B] font-bold underline">
                    {order.phone}
                  </a>
                </div>
                <div>
                  <strong>Địa chỉ:</strong> {order.address || "Nhận tại quán"}
                </div>
                {order.note && (
                  <div>
                    <strong>Ghi chú:</strong> {order.note}
                  </div>
                )}
                <div>
                  <strong>Hình thức:</strong> {order.paymentMethod}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-serif text-base font-semibold text-ink uppercase">
                Chi tiết món ({order.items.length})
              </h3>
              <div className="divide-y divide-ink/10 border border-ink/20 rounded-2xl bg-paper-card overflow-hidden">
                {order.items.map((item: any) => (
                  <div key={item.id} className="p-3.5 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-bold text-ink">{item.name}</div>
                      {item.subCategory && (
                        <div className="text-[11px] text-[#2C6779] font-medium">
                          {item.subCategory}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-ink">
                        {item.quantity} x {formatVND(item.price)}
                      </div>
                      <div className="text-xs font-bold text-[#A1373B]">
                        {formatVND(item.quantity * item.price)}
                      </div>
                    </div>
                  </div>
                ))}

                <div className="p-4 bg-[#FDF4E3] flex items-center justify-between text-base font-bold text-ink border-t border-ink/15">
                  <span>Tổng tiền thanh toán:</span>
                  <span className="font-serif text-2xl text-[#A1373B] font-bold">
                    {formatVND(order.totalPrice)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: VietQR & Support */}
          <div className="md:col-span-5 flex flex-col justify-between gap-4">
            <div className="bg-paper p-5 rounded-2xl border-2 border-ink space-y-4 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8F1F4] text-[#1E4B59] rounded-full text-xs font-bold uppercase">
                <QrCode weight="duotone" className="w-3.5 h-3.5" />
                <span>Mã QR Thanh Toán Tự Động</span>
              </div>

              <div className="relative mx-auto max-w-[220px] bg-white p-3 rounded-xl border border-ink/25">
                <img
                  src={vietQrUrl}
                  alt="Mã QR Chuyển Khoản"
                  className="w-full h-auto rounded-lg"
                />
              </div>

              <div className="text-xs space-y-1.5 text-ink text-left bg-paper-card p-3.5 rounded-xl border border-ink/15">
                <div>
                  <strong>Ngân hàng:</strong> {paymentSettings.bankName}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <strong>Số tài khoản:</strong>{" "}
                    <span className="font-mono font-bold">
                      {paymentSettings.accountNo}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyField("accountNo", paymentSettings.accountNo)}
                    className="p-1 text-ink hover:text-[#A1373B] transition-colors"
                    title="Sao chép số tài khoản"
                    aria-label="Sao chép số tài khoản"
                  >
                    {copiedKey === "accountNo" ? (
                      <Check weight="bold" className="w-4 h-4 text-[#2C6779]" />
                    ) : (
                      <Copy weight="duotone" className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <div>
                  <strong>Chủ tài khoản:</strong> {paymentSettings.accountName}
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-ink/10">
                  <span>
                    <strong>Nội dung:</strong>{" "}
                    <span className="font-mono font-bold text-[#A1373B]">
                      {transferContent}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyField("content", transferContent)}
                    className="p-1 text-ink hover:text-[#A1373B] transition-colors"
                    title="Sao chép nội dung"
                    aria-label="Sao chép nội dung chuyển khoản"
                  >
                    {copiedKey === "content" ? (
                      <Check weight="bold" className="w-4 h-4 text-[#2C6779]" />
                    ) : (
                      <Copy weight="duotone" className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {paymentSettings.paymentNote && (
                  <p className="text-[11px] text-muted pt-1.5 border-t border-ink/10 leading-relaxed">
                    {paymentSettings.paymentNote}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <a
                href="https://www.facebook.com/messages/t/115777478290228"
                target="_blank"
                rel="noreferrer"
                className="btn-tactile w-full py-3 px-4 bg-[#1877F2] text-white rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <span className="w-5 h-5 rounded bg-white flex items-center justify-center">
                  <BrandIcon name="messenger" className="w-3.5 h-3.5" />
                </span>
                <span>Nhắn Tin Messenger Cho Trạm</span>
              </a>

              <a
                href="https://zalo.me/0941668405"
                target="_blank"
                rel="noreferrer"
                className="btn-tactile w-full py-3 px-4 bg-[#0068FF] text-white rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <span className="w-5 h-5 rounded bg-white flex items-center justify-center">
                  <BrandIcon name="zalo" className="w-4 h-4" />
                </span>
                <span>Xác Nhận Qua Zalo Nhanh</span>
              </a>

              <a
                href="tel:0941668405"
                className="btn-tactile w-full py-2.5 px-4 bg-ink hover:bg-ink-soft text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <PhoneCall weight="duotone" className="w-4 h-4 text-[#EC9D38]" />
                <span>Hotline: 0941 668 405</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
