"use client";

import React, { useState, useMemo } from "react";
import {
  Bank,
  QrCode,
  Money,
  FloppyDisk,
  Copy,
  Check,
  WarningCircle,
  Info,
  ShieldCheck,
  SpinnerGap,
  SlidersHorizontal,
} from "@phosphor-icons/react/dist/ssr";
import {
  normalizeAccountName,
  normalizeTransferPrefix,
  type BankOption,
  type PaymentSettings,
  type VietQrTemplate,
} from "@/lib/paymentShared";
import { formatTransferContent, getVietQRUrl } from "@/lib/vietqr";
import { formatVND } from "@/lib/utils";
import TramRibbon from "@/components/TramRibbon";
import BrandIcon from "@/components/BrandIcon";

interface AdminPaymentClientProps {
  initialSettings: PaymentSettings;
  banks: BankOption[];
}

export default function AdminPaymentClient({
  initialSettings,
  banks,
}: AdminPaymentClientProps) {
  const [settings, setSettings] = useState<PaymentSettings>(initialSettings);
  const [customBankMode, setCustomBankMode] = useState<boolean>(
    !banks.some((b) => b.id.toUpperCase() === initialSettings.bankId.toUpperCase())
  );
  const [testAmount, setTestAmount] = useState<number>(50000);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const previewOrderCode = "DL882910";

  const previewQrUrl = useMemo(() => {
    return getVietQRUrl({
      amount: testAmount,
      orderCode: previewOrderCode,
      paymentSettings: settings,
    });
  }, [settings, testAmount]);

  const previewTransferContent = useMemo(
    () => formatTransferContent(previewOrderCode, settings.transferPrefix),
    [settings.transferPrefix]
  );

  const handleBankSelect = (value: string) => {
    setSaveMessage(null);
    setErrorMessage(null);
    if (value === "__CUSTOM__") {
      setCustomBankMode(true);
      return;
    }
    setCustomBankMode(false);
    const found = banks.find((b) => b.id === value);
    if (found) {
      setSettings((prev) => ({
        ...prev,
        bankId: found.id,
        bankName: found.name,
      }));
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleToggleMethod = (
    field: "enableVietQR" | "enableCOD" | "enableZalo" | "enableMessenger"
  ) => {
    setSaveMessage(null);
    setErrorMessage(null);
    setSettings((prev) => {
      const next = { ...prev, [field]: !prev[field] };
      if (
        !next.enableVietQR &&
        !next.enableCOD &&
        !next.enableZalo &&
        !next.enableMessenger
      ) {
        setErrorMessage(
          "Cần giữ bật ít nhất 1 hình thức thanh toán để khách đặt hàng."
        );
        return prev;
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setErrorMessage(null);

    const prepared: PaymentSettings = {
      ...settings,
      bankId: settings.bankId.trim().toUpperCase(),
      bankName: settings.bankName.trim() || settings.bankId.trim().toUpperCase(),
      accountNo: settings.accountNo.trim().replace(/\s+/g, ""),
      accountName: normalizeAccountName(settings.accountName),
      transferPrefix: normalizeTransferPrefix(settings.transferPrefix),
    };

    if (prepared.enableVietQR) {
      if (!/^[A-Za-z0-9]{4,30}$/.test(prepared.accountNo)) {
        setErrorMessage(
          "Số tài khoản ngân hàng cần từ 4–30 ký tự chữ/số và không có khoảng trắng."
        );
        return;
      }
      if (!prepared.accountName || prepared.accountName.length < 2) {
        setErrorMessage("Vui lòng nhập tên chủ tài khoản nhận tiền.");
        return;
      }
    }

    try {
      setIsSaving(true);
      const res = await fetch("/api/admin/payment-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: prepared }),
      });
      const json = await res.json();

      if (!res.ok || !json?.success) {
        setErrorMessage(
          json?.error || "Không thể lưu thiết lập tài khoản thanh toán."
        );
        return;
      }

      if (json.data?.settings) {
        setSettings(json.data.settings);
      }
      setSaveMessage(
        "Đã lưu tài khoản thanh toán! VietQR, Giỏ hàng, Đơn hàng và Trợ lý AI đã được đồng bộ ngay."
      );
    } catch {
      setErrorMessage("Lỗi kết nối máy chủ khi lưu thiết lập thanh toán.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-[#A1373B] tracking-wider">
            Cấu Hình Thu Tiền &amp; VietQR
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Thiết Lập Tài Khoản Thanh Toán
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Thay đổi số tài khoản ngân hàng nhận VietQR và bật/tắt các phương thức thanh toán hiển thị cho khách.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E8F1F4] border border-[#2C6779]/30 text-[#1E4B59] text-xs font-bold">
          <ShieldCheck weight="duotone" className="w-4 h-4 shrink-0" />
          <span>Đồng bộ toàn hệ thống &amp; AI Chat</span>
        </div>
      </div>

      {saveMessage && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-[#E7F5EC] border-2 border-[#2D8A56]/50 text-[#1B5E3A] text-xs sm:text-sm font-bold shadow-xs">
          <Check weight="bold" className="w-5 h-5 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-[#FAECEC] border-2 border-[#A1373B]/50 text-[#7E2930] text-xs sm:text-sm font-bold shadow-xs">
          <WarningCircle weight="duotone" className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Bank Account & Methods Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-6">
          {/* Card 1: Bank Account Info */}
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-ink/15">
                <Bank weight="duotone" className="w-5 h-5 text-[#2C6779]" />
                <h2 className="font-serif text-lg font-semibold text-ink uppercase">
                  Tài Khoản Ngân Hàng Nhận Chuyển Khoản
                </h2>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                  Chọn ngân hàng (VietQR) <span className="text-[#A1373B]">*</span>
                </label>
                <select
                  value={customBankMode ? "__CUSTOM__" : settings.bankId}
                  onChange={(e) => handleBankSelect(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white text-sm font-bold text-ink focus:outline-none focus:border-[#2C6779]"
                >
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} — {b.name}
                    </option>
                  ))}
                  <option value="__CUSTOM__">
                    Ngân hàng khác (nhập mã BIN / VietQR thủ công)...
                  </option>
                </select>
              </div>

              {customBankMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#FDF4E3] border border-ink/20">
                  <div>
                    <label className="block text-xs font-bold uppercase text-ink mb-1">
                      Mã ngân hàng / BIN VietQR
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.bankId}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          bankId: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                        }))
                      }
                      placeholder="VD: MB, VCB, 970422"
                      className="w-full px-3 py-2 rounded-xl border-2 border-ink bg-white font-mono text-sm font-bold text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-ink mb-1">
                      Tên hiển thị ngân hàng
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.bankName}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, bankName: e.target.value }))
                      }
                      placeholder="VD: Cake by VPBank"
                      className="w-full px-3 py-2 rounded-xl border-2 border-ink bg-white text-sm font-semibold text-ink"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                    Số tài khoản <span className="text-[#A1373B]">*</span>
                  </label>
                  <input
                    type="text"
                    required={settings.enableVietQR}
                    value={settings.accountNo}
                    onChange={(e) => {
                      setSaveMessage(null);
                      setSettings((prev) => ({
                        ...prev,
                        accountNo: e.target.value.replace(/\s+/g, ""),
                      }));
                    }}
                    placeholder="Ví dụ: 0941668405"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white font-mono text-sm font-bold text-ink focus:outline-none focus:border-[#A1373B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                    Tiền tố nội dung chuyển khoản
                  </label>
                  <input
                    type="text"
                    value={settings.transferPrefix}
                    maxLength={12}
                    onChange={(e) => {
                      setSaveMessage(null);
                      setSettings((prev) => ({
                        ...prev,
                        transferPrefix: e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, ""),
                      }));
                    }}
                    placeholder="Ví dụ: TRAM"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white font-mono text-sm font-bold text-[#A1373B] focus:outline-none focus:border-[#A1373B]"
                  />
                  <span className="text-[11px] text-muted mt-1 block">
                    Nội dung tự động:{" "}
                    <strong className="font-mono text-ink">
                      {previewTransferContent}
                    </strong>
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                  Tên chủ tài khoản (viết HOA không dấu){" "}
                  <span className="text-[#A1373B]">*</span>
                </label>
                <input
                  type="text"
                  required={settings.enableVietQR}
                  value={settings.accountName}
                  onChange={(e) => {
                    setSaveMessage(null);
                    setSettings((prev) => ({
                      ...prev,
                      accountName: e.target.value,
                    }));
                  }}
                  onBlur={() =>
                    setSettings((prev) => ({
                      ...prev,
                      accountName: normalizeAccountName(prev.accountName),
                    }))
                  }
                  placeholder="Ví dụ: NGUYEN VAN A hoặc TRAM CHANH DA LAT"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white text-sm font-bold uppercase text-ink focus:outline-none focus:border-[#A1373B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                    Kiểu hiển thị mã QR
                  </label>
                  <select
                    value={settings.qrTemplate}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        qrTemplate: e.target.value as VietQrTemplate,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white text-xs font-bold text-ink"
                  >
                    <option value="compact2">Compact 2 (Đầy đủ logo &amp; thông tin — Khuyên dùng)</option>
                    <option value="compact">Compact (Gọn vừa)</option>
                    <option value="qr_only">QR Only (Chỉ mã QR thuần)</option>
                    <option value="print">Print (Mẫu in quầy thu ngân)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                    Ghi chú dưới mã QR (tuỳ chọn)
                  </label>
                  <input
                    type="text"
                    value={settings.paymentNote}
                    maxLength={240}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        paymentNote: e.target.value,
                      }))
                    }
                    placeholder="Lời nhắc khách khi chuyển khoản..."
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white text-xs font-medium text-ink"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Payment Method Toggles */}
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-ink/15">
                <SlidersHorizontal weight="duotone" className="w-5 h-5 text-[#EC9D38]" />
                <h2 className="font-serif text-lg font-semibold text-ink uppercase">
                  Bật / Tắt Hình Thức Thanh Toán
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    field: "enableVietQR" as const,
                    title: "Quét mã VietQR tự động",
                    desc: "Tạo QR tự động điền tiền & nội dung đơn",
                    icon: <QrCode weight="duotone" className="w-5 h-5 text-[#2C6779]" />,
                  },
                  {
                    field: "enableCOD" as const,
                    title: "Tiền mặt khi nhận (COD)",
                    desc: "Thanh toán trực tiếp cho nhân viên giao",
                    icon: <Money weight="duotone" className="w-5 h-5 text-[#EC9D38]" />,
                  },
                  {
                    field: "enableZalo" as const,
                    title: "Xác nhận qua Zalo Trạm",
                    desc: "Sao chép đơn hàng & mở khung chat Zalo",
                    icon: <BrandIcon name="zalo" className="w-5 h-5" />,
                  },
                  {
                    field: "enableMessenger" as const,
                    title: "Xác nhận qua Messenger",
                    desc: "Sao chép đơn hàng & mở Facebook Messenger",
                    icon: <BrandIcon name="messenger" className="w-5 h-5" />,
                  },
                ].map((item) => {
                  const enabled = settings[item.field];
                  return (
                    <button
                      key={item.field}
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => handleToggleMethod(item.field)}
                      className={`text-left p-3.5 rounded-2xl border-2 transition-colors flex items-start justify-between gap-3 ${
                        enabled
                          ? "bg-[#FDF4E3] border-ink shadow-xs"
                          : "bg-paper border-ink/20 opacity-70"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="mt-0.5 shrink-0">{item.icon}</div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold uppercase text-ink leading-snug">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-muted leading-snug mt-0.5">
                            {item.desc}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 mt-0.5 inline-flex items-center w-11 h-6 rounded-full border-2 border-ink p-0.5 transition-colors ${
                          enabled ? "bg-[#2D8A56] justify-end" : "bg-ink/20 justify-start"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white border border-ink" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-ink/15">
                <p className="text-[11px] text-muted flex items-center gap-1.5">
                  <Info weight="duotone" className="w-4 h-4 text-[#2C6779] shrink-0" />
                  <span>Cần bật tối thiểu 1 phương thức để khách hàng hoàn tất giỏ hàng.</span>
                </p>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-tactile px-5 py-3 bg-[#A1373B] hover:bg-[#7E2930] text-white rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                      <span>Đang lưu thiết lập...</span>
                    </>
                  ) : (
                    <>
                      <FloppyDisk weight="duotone" className="w-4 h-4" />
                      <span>Lưu Tài Khoản Thanh Toán</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* RIGHT COLUMN: Live VietQR Test Preview */}
        <div className="lg:col-span-5">
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden sticky top-6">
            <TramRibbon height="h-1" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-ink/15">
                <div className="flex items-center gap-2">
                  <QrCode weight="duotone" className="w-5 h-5 text-[#A1373B]" />
                  <h2 className="font-serif text-lg font-semibold text-ink uppercase">
                    Xem Trước Mã VietQR
                  </h2>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E8F1F4] text-[#1E4B59]">
                  Trực tiếp
                </span>
              </div>

              <div className="bg-paper rounded-2xl border-2 border-ink p-4 text-center space-y-3">
                <div className="max-w-[230px] mx-auto bg-white p-2.5 rounded-xl border border-ink/20">
                  <img
                    src={previewQrUrl}
                    alt="Xem trước mã VietQR"
                    className="w-full h-auto rounded-lg"
                  />
                </div>

                <div className="flex items-center justify-center gap-2 text-xs">
                  <label htmlFor="previewAmountInput" className="font-bold text-ink">
                    Số tiền thử:
                  </label>
                  <input
                    id="previewAmountInput"
                    type="number"
                    min={1000}
                    step={5000}
                    value={testAmount}
                    onChange={(e) => setTestAmount(Math.max(1000, Number(e.target.value) || 0))}
                    className="w-28 px-2.5 py-1 rounded-lg border border-ink/40 bg-white font-mono text-xs font-bold text-[#A1373B] text-right"
                  />
                  <span className="font-bold text-muted">{formatVND(testAmount)}</span>
                </div>
              </div>

              <div className="bg-[#FDF4E3] rounded-2xl border border-ink/20 p-4 text-xs space-y-2 text-ink">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted font-semibold">Ngân hàng:</span>
                  <span className="font-bold text-right">{settings.bankName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted font-semibold">Số tài khoản:</span>
                  <button
                    type="button"
                    onClick={() => handleCopy("acc", settings.accountNo)}
                    className="inline-flex items-center gap-1 font-mono font-bold text-ink hover:text-[#A1373B]"
                  >
                    <span>{settings.accountNo}</span>
                    {copiedKey === "acc" ? (
                      <Check weight="bold" className="w-3.5 h-3.5 text-[#1B5E3A]" />
                    ) : (
                      <Copy weight="duotone" className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted font-semibold">Chủ tài khoản:</span>
                  <span className="font-bold text-right uppercase">
                    {normalizeAccountName(settings.accountName || "") || "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-ink/10">
                  <span className="text-muted font-semibold">Nội dung mẫu:</span>
                  <button
                    type="button"
                    onClick={() => handleCopy("content", previewTransferContent)}
                    className="inline-flex items-center gap-1 font-mono font-bold text-[#A1373B]"
                  >
                    <span>{previewTransferContent}</span>
                    {copiedKey === "content" ? (
                      <Check weight="bold" className="w-3.5 h-3.5 text-[#1B5E3A]" />
                    ) : (
                      <Copy weight="duotone" className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-muted leading-relaxed">
                Mẹo: Bạn hãy mở app ngân hàng quét thử mã QR xem trước ở trên để chắc chắn hiện đúng tên chủ tài khoản &amp; số tài khoản trước khi bấm lưu nhé.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
