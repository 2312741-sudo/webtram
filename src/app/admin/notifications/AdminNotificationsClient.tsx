"use client";

import React, { useState } from "react";
import {
  BellRinging,
  Check,
  CheckCircle,
  FloppyDisk,
  Key,
  LinkSimple,
  MagnifyingGlass,
  PaperPlaneTilt,
  ShieldCheck,
  SpinnerGap,
  Trash,
  UsersThree,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import TramRibbon from "@/components/TramRibbon";

interface TelegramConfigClient {
  enabled: boolean;
  chatIds: string;
  siteUrl: string;
  includeOrderLink: boolean;
}

interface DetectedChat {
  chatId: string;
  title: string;
  type: string;
  username?: string;
}

interface AdminNotificationsClientProps {
  initialConfig: TelegramConfigClient;
  hasToken: boolean;
  maskedToken: string;
  tokenSource: "db" | "env" | "none";
  dbHealth?: { ok: boolean; error?: string };
}

export default function AdminNotificationsClient({
  initialConfig,
  hasToken: initialHasToken,
  maskedToken: initialMaskedToken,
  tokenSource: initialTokenSource,
  dbHealth,
}: AdminNotificationsClientProps) {
  const [config, setConfig] = useState<TelegramConfigClient>(initialConfig);
  const [tokenState, setTokenState] = useState({
    hasToken: initialHasToken,
    maskedToken: initialMaskedToken,
    tokenSource: initialTokenSource,
  });
  const [botTokenInput, setBotTokenInput] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [isClearingToken, setIsClearingToken] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  const [detectedBotName, setDetectedBotName] = useState<string | null>(null);
  const [detectedChats, setDetectedChats] = useState<DetectedChat[]>([]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const tokenSourceBadge =
    tokenState.tokenSource === "db"
      ? {
          text: "Đã lưu trong DB",
          className: "bg-[#FDF4E3] text-[#8C520D] border-[#EC9D38]/60",
        }
      : tokenState.tokenSource === "env"
        ? {
            text: "Từ .env",
            className: "bg-[#E8F1F4] text-[#1E4B59] border-[#2C6779]/40",
          }
        : {
            text: "Chưa có Token",
            className: "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/40",
          };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaveMessage(null);
    setErrorMessage(null);

    try {
      setIsSaving(true);
      const trimmedToken = botTokenInput.trim();
      const res = await fetch("/api/admin/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          ...(trimmedToken ? { botToken: trimmedToken } : {}),
        }),
      });
      const json = await res.json();

      if (!res.ok || !json?.success) {
        setErrorMessage(
          json?.error || "Không thể lưu cấu hình thông báo Telegram."
        );
        return;
      }

      const d = json.data;
      if (d?.config) setConfig(d.config);
      setTokenState({
        hasToken: Boolean(d?.hasToken),
        maskedToken: d?.maskedToken || "",
        tokenSource: d?.tokenSource || "none",
      });
      if (trimmedToken && d?.savedToDb) {
        setBotTokenInput("");
      }
      setSaveMessage(
        "Đã lưu cấu hình Telegram! Mọi đơn hàng mới từ Giỏ hàng hoặc AI Chat sẽ tự động báo về nhóm ngay lập tức."
      );
    } catch {
      setErrorMessage("Lỗi kết nối máy chủ khi lưu cấu hình Telegram.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearToken = async () => {
    setSaveMessage(null);
    setErrorMessage(null);
    try {
      setIsClearingToken(true);
      const res = await fetch("/api/admin/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config, clearBotToken: true }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMessage(json?.error || "Không thể xóa Bot Token đã lưu.");
        return;
      }
      const d = json.data;
      setTokenState({
        hasToken: Boolean(d?.hasToken),
        maskedToken: d?.maskedToken || "",
        tokenSource: d?.tokenSource || "none",
      });
      setSaveMessage("Đã xóa Telegram Bot Token khỏi cơ sở dữ liệu.");
    } catch {
      setErrorMessage("Lỗi kết nối khi xóa Telegram Bot Token.");
    } finally {
      setIsClearingToken(false);
    }
  };

  const handleDetectChats = async () => {
    setSaveMessage(null);
    setErrorMessage(null);
    try {
      setIsDetecting(true);
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "detect_chats",
          ...(botTokenInput.trim() ? { botToken: botTokenInput.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMessage(
          json?.error ||
            "Không tìm thấy nhóm Telegram. Hãy kiểm tra lại Bot Token."
        );
        return;
      }

      const d = json.data;
      const chats: DetectedChat[] = Array.isArray(d?.chats) ? d.chats : [];
      setDetectedBotName(
        d?.botUsername ? `@${d.botUsername}` : d?.botName || "Telegram Bot"
      );
      setDetectedChats(chats);

      if (chats.length === 0) {
        setErrorMessage(
          "Bot hoạt động bình thường nhưng chưa thấy tin nhắn nào gần đây. Bạn hãy mở nhóm Telegram của quán, nhắn chữ 'ok' vào nhóm rồi bấm Tìm lại nhé!"
        );
      } else {
        if (!config.chatIds.trim()) {
          setConfig((prev) => ({
            ...prev,
            chatIds: chats[0].chatId,
            enabled: true,
          }));
        }
        setSaveMessage(
          `Đã tìm thấy ${chats.length} nhóm/cuộc trò chuyện! Bấm vào nhóm bên dưới để chọn nhận đơn.`
        );
      }
    } catch {
      setErrorMessage("Lỗi kết nối máy chủ khi tìm nhóm Telegram.");
    } finally {
      setIsDetecting(false);
    }
  };

  const handleSelectChatId = (chatId: string) => {
    setConfig((prev) => {
      const existing = prev.chatIds
        .split(/[\s,;]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      if (existing.includes(chatId)) return prev;
      return {
        ...prev,
        chatIds: existing.length > 0 ? `${existing.join(", ")}, ${chatId}` : chatId,
      };
    });
  };

  const handleSendTest = async () => {
    setSaveMessage(null);
    setErrorMessage(null);
    try {
      setIsTesting(true);
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          ...(botTokenInput.trim() ? { botToken: botTokenInput.trim() } : {}),
          chatIds: config.chatIds,
          siteUrl: config.siteUrl,
          includeOrderLink: config.includeOrderLink,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMessage(
          json?.error || "Gửi tin nhắn thử thất bại. Vui lòng kiểm tra Token & Chat ID."
        );
        return;
      }
      setSaveMessage(
        `Đã gửi tin nhắn đơn hàng thử thành công tới ${
          json.data?.sentCount || 1
        } nhóm Telegram! Hãy kiểm tra điện thoại và bấm Lưu Cấu Hình nhé.`
      );
    } catch {
      setErrorMessage("Lỗi kết nối khi gửi tin nhắn thử Telegram.");
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-[#A1373B] tracking-wider">
            Báo Đơn Tự Động • Miễn Phí 0đ
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Thông Báo Đơn Hàng Về Telegram
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Khách vừa bấm đặt hàng (Giỏ hàng hoặc AI Chat) → 1 giây sau nổ tin nhắn đầy đủ về điện thoại chủ quán &amp; quầy pha chế.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E8F1F4] border border-[#2C6779]/30 text-[#1E4B59] text-xs font-bold shrink-0">
          <ShieldCheck weight="duotone" className="w-4 h-4 shrink-0" />
          <span>Không cần Zalo OA • 0đ vĩnh viễn</span>
        </div>
      </div>

      {dbHealth && !dbHealth.ok && (
        <div className="p-4 rounded-2xl border-2 border-[#A1373B] bg-[#FAECEC] text-[#7E2930] text-xs sm:text-sm font-bold flex items-start gap-2.5">
          <WarningCircle weight="duotone" className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div>Cảnh báo kết nối cơ sở dữ liệu:</div>
            <p className="font-medium text-xs mt-0.5">{dbHealth.error}</p>
          </div>
        </div>
      )}

      {saveMessage && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-[#E7F5EC] border-2 border-[#2D8A56]/50 text-[#1B5E3A] text-xs sm:text-sm font-bold">
          <CheckCircle weight="duotone" className="w-5 h-5 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-[#FAECEC] border-2 border-[#A1373B]/50 text-[#7E2930] text-xs sm:text-sm font-bold">
          <WarningCircle weight="duotone" className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Config Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-6">
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="p-6 space-y-5">
              {/* Master Switch */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border-2 border-ink/20 bg-paper">
                <div>
                  <div className="text-sm font-bold text-ink">
                    Bật tự động gửi đơn qua Telegram
                  </div>
                  <p className="text-xs text-muted mt-0.5">
                    Gửi thông báo ngay khi khách tạo đơn mới trên website.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.enabled}
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
                  }
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 text-xs font-bold transition-colors shrink-0 ${
                    config.enabled
                      ? "bg-[#E7F5EC] text-[#1B5E3A] border-[#2D8A56]/50"
                      : "bg-paper-card text-muted border-ink/25"
                  }`}
                >
                  <span
                    className={`inline-flex items-center w-9 h-5 rounded-full border border-ink/60 p-0.5 transition-colors ${
                      config.enabled
                        ? "bg-[#2D8A56] justify-end"
                        : "bg-ink/25 justify-start"
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white" />
                  </span>
                  <span>{config.enabled ? "Đang bật" : "Đang tắt"}</span>
                </button>
              </div>

              {/* Bot Token */}
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-ink bg-[#FDF4E3]/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Key weight="duotone" className="w-4 h-4 text-[#8C520D]" />
                    <span className="text-xs font-bold uppercase text-ink">
                      Telegram Bot Token (từ @BotFather)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${tokenSourceBadge.className}`}
                    >
                      {tokenSourceBadge.text}
                    </span>
                    {tokenState.hasToken && tokenState.maskedToken && (
                      <code className="px-2.5 py-0.5 rounded-lg bg-paper-card border border-ink/25 text-xs font-mono font-bold text-ink">
                        {tokenState.maskedToken}
                      </code>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="password"
                    autoComplete="off"
                    value={botTokenInput}
                    onChange={(e) => setBotTokenInput(e.target.value)}
                    placeholder="Dán Token từ @BotFather (ví dụ: 7123456789:AAF...)"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white text-sm font-mono text-ink focus:outline-none focus:border-[#2C6779]"
                  />
                  {tokenState.tokenSource === "db" && (
                    <button
                      type="button"
                      onClick={handleClearToken}
                      disabled={isClearingToken}
                      className="btn-tactile px-3.5 py-2.5 rounded-xl border-2 border-ink bg-paper-card hover:bg-[#FAECEC] text-[#A1373B] text-xs font-bold uppercase flex items-center justify-center gap-1.5 shrink-0"
                    >
                      {isClearingToken ? (
                        <SpinnerGap weight="bold" className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash weight="bold" className="w-3.5 h-3.5" />
                      )}
                      <span>Xóa Token</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleDetectChats}
                    disabled={isDetecting}
                    className="btn-tactile px-4 py-2 bg-[#2C6779] hover:bg-[#1E4B59] text-white rounded-xl border-2 border-ink shadow-[0_2px_0_#181C1F] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    {isDetecting ? (
                      <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                    ) : (
                      <MagnifyingGlass weight="bold" className="w-4 h-4" />
                    )}
                    <span>
                      {isDetecting ? "Đang dò nhóm..." : "Tự động tìm nhóm Chat ID"}
                    </span>
                  </button>

                  {detectedBotName && (
                    <span className="text-xs font-bold text-[#1B5E3A] bg-[#E7F5EC] px-2.5 py-1 rounded-lg border border-[#2D8A56]/40">
                      Bot hợp lệ: {detectedBotName}
                    </span>
                  )}
                </div>

                {detectedChats.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase text-ink">
                      Nhóm / tài khoản tìm thấy (bấm để chọn):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {detectedChats.map((c) => {
                        const isSelected = config.chatIds.includes(c.chatId);
                        return (
                          <button
                            key={c.chatId}
                            type="button"
                            onClick={() => handleSelectChatId(c.chatId)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                              isSelected
                                ? "bg-[#E7F5EC] border-[#1B5E3A] text-[#1B5E3A]"
                                : "bg-white border-ink/30 text-ink hover:border-ink"
                            }`}
                          >
                            <UsersThree weight="duotone" className="w-3.5 h-3.5" />
                            <span>{c.title}</span>
                            <code className="text-[11px] opacity-80 font-mono">
                              ({c.chatId})
                            </code>
                            {isSelected && <Check weight="bold" className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Chat IDs Input */}
              <div>
                <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                  Chat ID nhận thông báo (hỗ trợ nhiều ID cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={config.chatIds}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, chatIds: e.target.value }))
                  }
                  placeholder="Ví dụ: -1001234567890 hoặc bấm 'Tự động tìm nhóm' ở trên"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-white font-mono text-sm font-bold text-ink focus:outline-none focus:border-[#2C6779]"
                />
              </div>

              {/* Site URL + Inline Link Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink mb-1.5">
                    Link web gắn trên nút xem đơn
                  </label>
                  <div className="relative">
                    <LinkSimple
                      weight="bold"
                      className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="url"
                      value={config.siteUrl}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, siteUrl: e.target.value }))
                      }
                      placeholder="https://tramdalat.id.vn"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border-2 border-ink bg-white text-xs font-mono font-semibold text-ink"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-ink/20 bg-paper">
                  <input
                    type="checkbox"
                    id="includeOrderLinkCheck"
                    checked={config.includeOrderLink}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        includeOrderLink: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#A1373B]"
                  />
                  <label
                    htmlFor="includeOrderLinkCheck"
                    className="text-xs font-bold text-ink cursor-pointer"
                  >
                    Đính kèm nút mở nhanh Admin POS &amp; trang đơn khách
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-ink/15">
                <button
                  type="button"
                  onClick={handleSendTest}
                  disabled={isTesting}
                  className="btn-tactile px-4 py-3 bg-[#2C6779] hover:bg-[#1E4B59] text-white rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_3px_0_#181C1F] inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isTesting ? (
                    <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                  ) : (
                    <PaperPlaneTilt weight="duotone" className="w-4 h-4" />
                  )}
                  <span>{isTesting ? "Đang gửi thử..." : "Gửi Tin Nhắn Thử Ngay"}</span>
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-tactile px-6 py-3 bg-[#A1373B] hover:bg-[#7E2930] text-white rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_3px_0_#181C1F] inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isSaving ? (
                    <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                  ) : (
                    <FloppyDisk weight="duotone" className="w-4 h-4" />
                  )}
                  <span>{isSaving ? "Đang lưu..." : "Lưu Cấu Hình Telegram"}</span>
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* RIGHT COLUMN (5 cols): 2-Minute Guide & Phone Preview */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-ink/15">
                <BellRinging weight="duotone" className="w-5 h-5 text-[#EC9D38]" />
                <h2 className="font-serif text-lg font-semibold text-ink uppercase">
                  Hướng Dẫn Cài Đặt (2 Phút)
                </h2>
              </div>

              <ol className="space-y-3 text-xs text-ink leading-relaxed">
                <li className="p-3 rounded-xl bg-paper border border-ink/15">
                  <strong className="text-[#A1373B] block mb-0.5">
                    Bước 1: Tạo Bot trên Telegram
                  </strong>
                  Mở app Telegram → tìm <strong>@BotFather</strong> → nhắn{" "}
                  <code className="font-mono font-bold">/newbot</code> → đặt tên và username (kết thúc bằng chữ <code className="font-mono">bot</code>) → copy đoạn <strong>Token</strong> dán sang ô bên trái.
                </li>
                <li className="p-3 rounded-xl bg-paper border border-ink/15">
                  <strong className="text-[#2C6779] block mb-0.5">
                    Bước 2: Thêm Bot vào nhóm của quán
                  </strong>
                  Tạo 1 nhóm Telegram (gồm chủ quán &amp; nhân viên pha chế) → thêm bot vừa tạo vào nhóm → nhắn 1 chữ{" "}
                  <code className="font-mono font-bold">ok</code> trong nhóm.
                </li>
                <li className="p-3 rounded-xl bg-paper border border-ink/15">
                  <strong className="text-[#1B5E3A] block mb-0.5">
                    Bước 3: Tìm nhóm &amp; Bật thông báo
                  </strong>
                  Bấm <strong>Tự động tìm nhóm Chat ID</strong> → chọn nhóm hiện ra → bấm{" "}
                  <strong>Gửi Tin Nhắn Thử Ngay</strong> để kiểm tra nổ chuông điện thoại → bấm{" "}
                  <strong>Lưu Cấu Hình Telegram</strong>.
                </li>
              </ol>

              <div className="bg-[#FDF4E3] rounded-2xl border border-ink/25 p-4 space-y-2 text-xs font-mono text-ink">
                <div className="text-[11px] font-sans font-bold uppercase text-[#8C520D]">
                  Mẫu tin nhắn nổ về điện thoại khi có đơn:
                </div>
                <div className="bg-white rounded-xl p-3 border border-ink/15 space-y-1 text-[11px] leading-relaxed font-sans">
                  <div className="font-bold text-[#A1373B]">ĐƠN HÀNG MỚI #TR1112-8899</div>
                  <div>
                    <strong>Khách:</strong> Bảo Trâm — <span className="underline">0912 345 678</span>
                  </div>
                  <div>
                    <strong>Địa chỉ:</strong> 12 Trần Phú, Đà Lạt
                  </div>
                  <div>
                    <strong>Thanh toán:</strong> VietQR Tự Động
                  </div>
                  <div className="pt-1 border-t border-ink/10">
                    1. <strong>Trà Olong - Chanh tươi</strong> x2 = 40.000đ
                    <br />
                    2. <strong>Bánh Lăn Phô Mai Chảy</strong> x1 = 15.000đ
                  </div>
                  <div className="font-bold text-[#A1373B] pt-1">
                    TỔNG THU: 55.000đ
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
