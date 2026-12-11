"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBagOpen,
  Trash,
  Plus,
  Minus,
  ArrowRight,
  QrCode,
  Money,
  WarningCircle,
  PhoneCall,
  User,
  MapPin,
  NotePencil,
  Moped,
} from "@phosphor-icons/react/dist/ssr";
import { useCartStore } from "@/store/useCartStore";
import { formatVND, getOptimizedImageSrc } from "@/lib/utils";
import {
  DEFAULT_PAYMENT_SETTINGS,
  type PaymentSettings,
} from "@/lib/paymentShared";
import SocialOrderModal from "@/components/SocialOrderModal";
import BrandIcon from "@/components/BrandIcon";
import TramRibbon from "@/components/TramRibbon";

export default function CartPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    getTotalAmount,
    getTotalCount,
  } = useCartStore();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "VIETQR" | "COD" | "ZALO" | "MESSENGER"
  >("VIETQR");

  const [socialModal, setSocialModal] = useState<{
    isOpen: boolean;
    channel: "zalo" | "messenger";
    orderCode: string;
    messageContent: string;
  }>({
    isOpen: false,
    channel: "messenger",
    orderCode: "",
    messageContent: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS
  );

  useEffect(() => {
    setMounted(true);
    let active = true;
    fetch("/api/payment-settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success || !json?.data) return;
        const cfg: PaymentSettings = json.data;
        setPaymentSettings(cfg);
        setPaymentMethod((prev) => {
          const isPrevEnabled =
            (prev === "VIETQR" && cfg.enableVietQR) ||
            (prev === "COD" && cfg.enableCOD) ||
            (prev === "ZALO" && cfg.enableZalo) ||
            (prev === "MESSENGER" && cfg.enableMessenger);
          if (isPrevEnabled) return prev;
          if (cfg.enableVietQR) return "VIETQR";
          if (cfg.enableCOD) return "COD";
          if (cfg.enableZalo) return "ZALO";
          if (cfg.enableMessenger) return "MESSENGER";
          return "COD";
        });
      })
      .catch(() => {
        // Keep DEFAULT_PAYMENT_SETTINGS silently
      });
    return () => {
      active = false;
    };
  }, []);

  if (!mounted) return null;

  const totalAmount = getTotalAmount();
  const totalCount = getTotalCount();

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!customerName.trim()) {
      setErrorMessage("Vui lòng nhập tên người nhận hàng");
      return;
    }

    if (!phone.trim()) {
      setErrorMessage("Vui lòng nhập số điện thoại để Trạm liên hệ xác nhận");
      return;
    }

    if (items.length === 0) {
      setErrorMessage("Giỏ hàng của bạn đang trống");
      return;
    }

    try {
      setIsSubmitting(true);

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          address,
          note,
          paymentMethod,
          items,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Không thể đặt hàng, vui lòng thử lại");
      }

      clearCart();

      if (paymentMethod === "ZALO" || paymentMethod === "MESSENGER") {
        const socialMsg = `Trạm ơi, mình vừa đặt đơn hàng #${data.data.orderCode}:\n- Khách: ${customerName} (${phone})\n- Địa chỉ: ${address || "Nhận tại quán"}\n- Ghi chú: ${note || "Không có"}\n- Tổng tiền: ${formatVND(totalAmount)}\n- Món đã chọn:\n${items.map((i, idx) => `  ${idx + 1}. ${i.name} x${i.quantity} = ${formatVND(i.price * i.quantity)}`).join("\n")}`;

        try {
          await navigator.clipboard.writeText(socialMsg);
        } catch (e) {}

        setSocialModal({
          isOpen: true,
          channel: paymentMethod === "ZALO" ? "zalo" : "messenger",
          orderCode: data.data.orderCode,
          messageContent: socialMsg,
        });
        return;
      }

      router.push(`/order/${data.data.orderCode}`);
    } catch (err: any) {
      setErrorMessage(err.message || "Đã xảy ra lỗi khi tạo đơn hàng");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <span className="text-xs font-bold text-[#A1373B] uppercase tracking-widest block mb-1">
          Giỏ Hàng & Thanh Toán
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
          Xác Nhận Đơn Hàng Của Bạn
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-20 bg-paper-card rounded-[32px] border border-ink/[0.07] soft-shadow-warm p-8 max-w-lg mx-auto">
          <ShoppingBagOpen weight="duotone" className="w-16 h-16 text-[#2C6779] mx-auto mb-4" />
          <h2 className="font-serif text-2xl font-semibold text-ink mb-2">
            Giỏ hàng của bạn đang trống
          </h2>
          <p className="text-sm text-muted mb-6">
            Hãy ghé qua thực đơn của Trạm để chọn những ly trà thanh mát, sữa hạt thơm lừng và bánh nướng hảo hạng nhé!
          </p>
          <Link
            href="/menu"
            className="btn-tactile sheen-surface inline-flex items-center gap-2 px-7 py-3.5 bg-[#A1373B] hover:bg-[#7E2930] text-white font-semibold text-sm rounded-full soft-shadow-warm"
          >
            <span>Khám phá thực đơn ngay</span>
            <ArrowRight weight="bold" className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Cart Items (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-paper-card rounded-[32px] border border-ink/[0.07] soft-shadow-warm overflow-hidden">
              <TramRibbon height="h-1.5" shimmer />
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-ink/[0.07]">
                  <h3 className="font-serif text-lg font-semibold text-ink">
                    Món đã chọn ({totalCount})
                  </h3>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs font-semibold text-muted hover:text-[#A1373B] transition-colors flex items-center gap-1"
                  >
                    <Trash weight="duotone" className="w-3.5 h-3.5" />
                    <span>Xóa tất cả</span>
                  </button>
                </div>

                <div className="divide-y divide-ink/[0.07] space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="pt-3 first:pt-0 flex items-center gap-4">
                      <img
                        src={getOptimizedImageSrc(item.image)}
                        alt={item.name}
                        width={80}
                        height={80}
                        decoding="async"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-[18px] object-cover bg-paper shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-ink text-base leading-snug truncate">
                          {item.name}
                        </h4>
                        {item.subCategory && (
                          <span className="text-xs font-semibold text-[#2C6779] block truncate">
                            {item.subCategory}
                          </span>
                        )}
                        <div className="text-sm font-bold text-[#A1373B] mt-1">
                          {formatVND(item.price)}
                        </div>
                      </div>

                      <div className="flex items-center border border-ink/10 rounded-full bg-paper/80 px-1 py-0.5 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          className="p-1.5 rounded-full hover:bg-white text-ink transition-colors"
                          aria-label="Giảm số lượng"
                        >
                          <Minus weight="bold" className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-ink min-w-[26px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          className="p-1.5 rounded-full hover:bg-white text-ink transition-colors"
                          aria-label="Tăng số lượng"
                        >
                          <Plus weight="bold" className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="p-2 text-muted hover:text-[#A1373B] transition-colors"
                        title="Xóa món này"
                        aria-label="Xóa món này"
                      >
                        <Trash weight="duotone" className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-ink/[0.07] flex items-center justify-between text-base font-bold text-ink">
                  <span>Tạm tính ({totalCount} phần):</span>
                  <span className="font-serif text-2xl font-bold text-[#A1373B]">
                    {formatVND(totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#FDF4E3]/80 rounded-[24px] border border-[#EC9D38]/25 p-4 text-xs font-semibold text-ink/85 space-y-2">
              <p className="flex items-center gap-2">
                <Moped weight="duotone" className="w-4 h-4 text-[#2C6779] shrink-0" />
                <span>Giao hàng nhanh nội thành Đà Lạt trong vòng 20 – 40 phút.</span>
              </p>
              <p className="flex items-center gap-2">
                <PhoneCall weight="duotone" className="w-4 h-4 text-[#A1373B] shrink-0" />
                <span>
                  Cần hỗ trợ gấp? Gọi ngay hotline:{" "}
                  <a href="tel:0941668405" className="text-[#A1373B] underline font-bold">
                    0941 668 405
                  </a>
                </span>
              </p>
            </div>
          </div>

          {/* RIGHT: Customer Form & Payment (5 cols) */}
          <div className="lg:col-span-5">
            <div className="bg-paper-card rounded-[32px] border border-ink/[0.07] soft-shadow-warm overflow-hidden">
              <TramRibbon height="h-1.5" shimmer />
              <div className="p-6 space-y-6">
                <h3 className="font-serif text-xl font-semibold text-ink border-b border-ink/[0.07] pb-3">
                  Thông Tin Nhận Hàng
                </h3>

                {errorMessage && (
                  <div className="p-3.5 rounded-2xl bg-[#FAECEC] border border-[#A1373B]/30 text-[#7E2930] text-xs font-semibold flex items-center gap-2">
                    <WarningCircle weight="duotone" className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitOrder} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Họ và tên <span className="text-[#A1373B]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Văn A"
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-paper/75 border border-ink/15 focus:border-[#2C6779] focus:bg-white text-sm font-medium text-ink outline-none transition-colors"
                      />
                      <User weight="duotone" className="w-4 h-4 text-ink/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Số điện thoại nhận hàng <span className="text-[#A1373B]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Ví dụ: 0912 345 678"
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-paper/75 border border-ink/15 focus:border-[#2C6779] focus:bg-white text-sm font-medium text-ink outline-none transition-colors"
                      />
                      <PhoneCall weight="duotone" className="w-4 h-4 text-ink/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Địa chỉ giao hàng (hoặc ghi &ldquo;Lấy tại quán&rdquo;)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Số nhà, tên đường hoặc khách sạn..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-paper/75 border border-ink/15 focus:border-[#2C6779] focus:bg-white text-sm font-medium text-ink outline-none transition-colors"
                      />
                      <MapPin weight="duotone" className="w-4 h-4 text-ink/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Ghi chú đơn hàng (tuỳ chọn)
                    </label>
                    <div className="relative">
                      <textarea
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Ít ngọt, nhiều đá, giao lúc 20h..."
                        className="w-full pl-10 pr-4 py-2 rounded-2xl bg-paper/75 border border-ink/15 focus:border-[#2C6779] focus:bg-white text-sm font-medium text-ink outline-none transition-colors resize-none"
                      />
                      <NotePencil weight="duotone" className="w-4 h-4 text-ink/60 absolute left-3.5 top-3" />
                    </div>
                  </div>

                  {/* Payment Methods */}
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-ink mb-2">
                      Hình thức thanh toán
                    </label>
                    <div className="space-y-2">
                      {paymentSettings.enableVietQR && (
                        <label
                          onClick={() => setPaymentMethod("VIETQR")}
                          className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                            paymentMethod === "VIETQR"
                              ? "border-[#2C6779]/50 bg-[#FDF4E3]/90 soft-shadow-warm"
                              : "border-ink/10 bg-paper-card hover:bg-paper/60"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            checked={paymentMethod === "VIETQR"}
                            onChange={() => setPaymentMethod("VIETQR")}
                            className="accent-[#A1373B]"
                          />
                          <QrCode weight="duotone" className="w-5 h-5 text-[#2C6779] shrink-0" />
                          <div className="flex-1">
                            <div className="text-xs font-bold text-ink">
                              Quét mã VietQR (Tự động điền tiền)
                            </div>
                            <div className="text-[11px] text-muted">
                              {paymentSettings.bankName} • STK{" "}
                              <span className="font-mono font-bold text-ink">
                                {paymentSettings.accountNo}
                              </span>
                            </div>
                          </div>
                        </label>
                      )}

                      {paymentSettings.enableCOD && (
                        <label
                          onClick={() => setPaymentMethod("COD")}
                          className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                            paymentMethod === "COD"
                              ? "border-[#2C6779]/50 bg-[#FDF4E3]/90 soft-shadow-warm"
                              : "border-ink/10 bg-paper-card hover:bg-paper/60"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            checked={paymentMethod === "COD"}
                            onChange={() => setPaymentMethod("COD")}
                            className="accent-[#A1373B]"
                          />
                          <Money weight="duotone" className="w-5 h-5 text-[#EC9D38] shrink-0" />
                          <div className="flex-1">
                            <div className="text-xs font-bold text-ink">
                              Tiền mặt khi nhận hàng (COD)
                            </div>
                            <div className="text-[11px] text-muted">
                              Thanh toán trực tiếp cho nhân viên giao hàng
                            </div>
                          </div>
                        </label>
                      )}

                      {paymentSettings.enableZalo && (
                        <label
                          onClick={() => setPaymentMethod("ZALO")}
                          className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                            paymentMethod === "ZALO"
                              ? "border-[#2C6779]/50 bg-[#FDF4E3]/90 soft-shadow-warm"
                              : "border-ink/10 bg-paper-card hover:bg-paper/60"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            checked={paymentMethod === "ZALO"}
                            onChange={() => setPaymentMethod("ZALO")}
                            className="accent-[#A1373B]"
                          />
                          <BrandIcon name="zalo" className="w-5 h-5" />
                          <div className="flex-1">
                            <div className="text-xs font-bold text-ink">
                              Xác nhận &amp; Gửi tin nhắn qua Zalo Trạm
                            </div>
                            <div className="text-[11px] text-muted">
                              Hệ thống tạo đơn và kết nối trực tiếp với Zalo quán
                            </div>
                          </div>
                        </label>
                      )}

                      {paymentSettings.enableMessenger && (
                        <label
                          onClick={() => setPaymentMethod("MESSENGER")}
                          className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                            paymentMethod === "MESSENGER"
                              ? "border-[#2C6779]/50 bg-[#FDF4E3]/90 soft-shadow-warm"
                              : "border-ink/10 bg-paper-card hover:bg-paper/60"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            checked={paymentMethod === "MESSENGER"}
                            onChange={() => setPaymentMethod("MESSENGER")}
                            className="accent-[#A1373B]"
                          />
                          <BrandIcon name="messenger" className="w-5 h-5" />
                          <div className="flex-1">
                            <div className="text-xs font-bold text-ink">
                              Xác nhận &amp; Gửi qua Messenger Facebook
                            </div>
                            <div className="text-[11px] text-muted">
                              Sao chép đơn hàng và mở tin nhắn Messenger cho Trạm
                            </div>
                          </div>
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="btn-tactile sheen-surface w-full py-4 bg-[#A1373B] hover:bg-[#7E2930] text-white font-semibold text-sm rounded-full soft-shadow-warm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <span>Đang xử lý đơn hàng...</span>
                      ) : (
                        <>
                          <span>Hoàn tất đặt hàng ({formatVND(totalAmount)})</span>
                          <ArrowRight weight="bold" className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      <SocialOrderModal
        isOpen={socialModal.isOpen}
        channel={socialModal.channel}
        orderCode={socialModal.orderCode}
        messageContent={socialModal.messageContent}
        onClose={() => {
          setSocialModal((prev) => ({ ...prev, isOpen: false }));
          router.push(`/order/${socialModal.orderCode}`);
        }}
      />
    </div>
  );
}
