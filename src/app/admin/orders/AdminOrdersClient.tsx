"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowsClockwise,
  BellRinging,
  Check,
  Printer,
  SpeakerHigh,
  SpeakerSlash,
  WarningCircle,
  X,
} from "@phosphor-icons/react/dist/ssr";
import { formatVND } from "@/lib/utils";
import TramRibbon from "@/components/TramRibbon";

interface OrderItemData {
  id: string;
  name: string;
  price: number;
  quantity: number;
  subCategory?: string | null;
}

interface OrderData {
  id: string;
  orderCode: string;
  customerName: string;
  phone: string;
  address?: string | null;
  note?: string | null;
  totalPrice: number;
  status: string;
  paymentMethod: string;
  isPaid: boolean;
  createdAt: string;
  items: OrderItemData[];
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: OrderData[];
}) {
  const [orders, setOrders] = useState<OrderData[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [autoPoll, setAutoPoll] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>(() =>
    new Date().toLocaleTimeString("vi-VN")
  );
  const [newOrderIds, setNewOrderIds] = useState<Record<string, boolean>>({});

  const seenOrderIdsRef = useRef<Set<string>>(
    new Set(initialOrders.map((o) => o.id))
  );
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playOrderChime = useCallback(() => {
    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextCtor) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }

      const playTone = (freq: number, startOffset: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
        gain.gain.exponentialRampToValueAtTime(
          0.22,
          ctx.currentTime + startOffset + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          ctx.currentTime + startOffset + duration
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + startOffset);
        osc.stop(ctx.currentTime + startOffset + duration + 0.02);
      };

      playTone(880, 0, 0.22);
      playTone(1174.66, 0.16, 0.34);
    } catch {
      // Browser audio autoplay policy might block before first click
    }
  }, []);

  const refreshOrders = useCallback(
    async (silent = false) => {
      if (!silent) setIsRefreshing(true);
      try {
        const res = await fetch("/api/orders?limit=50", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json?.success || !Array.isArray(json.data)) {
          if (!silent) {
            setErrorMessage(json?.error || "Không thể làm mới danh sách đơn.");
          }
          return;
        }

        const freshList: OrderData[] = json.data;
        const newlyArrivedPending: string[] = [];

        for (const ord of freshList) {
          if (!seenOrderIdsRef.current.has(ord.id)) {
            seenOrderIdsRef.current.add(ord.id);
            if (ord.status === "PENDING") {
              newlyArrivedPending.push(ord.id);
            }
          }
        }

        if (newlyArrivedPending.length > 0) {
          setNewOrderIds((prev) => {
            const next = { ...prev };
            for (const id of newlyArrivedPending) {
              next[id] = true;
            }
            return next;
          });
          if (soundEnabled) {
            playOrderChime();
          }
        }

        setOrders(freshList);
        setLastUpdatedLabel(new Date().toLocaleTimeString("vi-VN"));
      } catch {
        if (!silent) {
          setErrorMessage("Lỗi kết nối khi làm mới danh sách đơn.");
        }
      } finally {
        if (!silent) setIsRefreshing(false);
      }
    },
    [playOrderChime, soundEnabled]
  );

  useEffect(() => {
    if (!autoPoll) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshOrders(true);
      }
    }, 12000);
    return () => window.clearInterval(interval);
  }, [autoPoll, refreshOrders]);

  const clearNewHighlight = (orderId: string) => {
    setNewOrderIds((prev) => {
      if (!prev[orderId]) return prev;
      const next = { ...prev };
      delete next[orderId];
      return next;
    });
  };

  const statuses = [
    { key: "ALL", label: "Tất cả" },
    { key: "PENDING", label: "Chờ xác nhận" },
    { key: "CONFIRMED", label: "Đã xác nhận" },
    { key: "PREPARING", label: "Đang pha chế" },
    { key: "DELIVERING", label: "Đang giao" },
    { key: "COMPLETED", label: "Hoàn tất" },
    { key: "CANCELLED", label: "Đã hủy" },
  ];

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    setErrorMessage(null);
    clearNewHighlight(orderId);
    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
      } else {
        setErrorMessage(data?.error || "Không thể cập nhật trạng thái đơn hàng.");
      }
    } catch (e) {
      console.error(e);
      setErrorMessage("Lỗi kết nối khi cập nhật trạng thái đơn hàng.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTogglePaid = async (orderId: string, currentPaid: boolean) => {
    setErrorMessage(null);
    clearNewHighlight(orderId);
    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaid: !currentPaid }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, isPaid: !currentPaid } : o
          )
        );
      } else {
        setErrorMessage(data?.error || "Không thể cập nhật trạng thái thanh toán.");
      }
    } catch (e) {
      console.error(e);
      setErrorMessage("Lỗi kết nối khi cập nhật trạng thái thanh toán.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePrintReceipt = (order: OrderData) => {
    clearNewHighlight(order.id);
    const printWin = window.open("", "_blank", "width=380,height=640");
    if (!printWin) {
      setErrorMessage(
        "Trình duyệt đang chặn cửa sổ in. Vui lòng cho phép popup để in bill K80."
      );
      return;
    }

    const itemsRowsHtml = order.items
      .map(
        (item) => `
          <tr>
            <td style="padding:4px 0;vertical-align:top;">
              <div style="font-weight:700;">${escapeHtml(item.name)}</div>
              <div style="font-size:11px;color:#555;">${item.quantity} x ${escapeHtml(
                formatVND(item.price)
              )}</div>
            </td>
            <td style="padding:4px 0;text-align:right;font-weight:700;vertical-align:top;">
              ${escapeHtml(formatVND(item.quantity * item.price))}
            </td>
          </tr>
        `
      )
      .join("");

    const createdStr = new Date(order.createdAt).toLocaleString("vi-VN");
    const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Bill #${escapeHtml(order.orderCode)} - Trạm Đà Lạt</title>
  <style>
    @page { size: 80mm auto; margin: 4mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      width: 72mm;
      margin: 0 auto;
      padding: 4px;
      color: #111;
      font-size: 12px;
      line-height: 1.4;
    }
    .center { text-align: center; }
    .line { border-top: 1px dashed #333; margin: 8px 0; }
    table { width: 100%; border-collapse: collapse; }
    .total { font-size: 15px; font-weight: 800; display: flex; justify-content: space-between; margin-top: 6px; }
    @media print { body { width: 100%; } }
  </style>
</head>
<body>
  <div class="center">
    <div style="font-size:16px;font-weight:800;letter-spacing:0.5px;">TRẠM ĐÀ LẠT</div>
    <div style="font-size:11px;">Trạm Chanh • Trạm Sữa • Trạm Bánh</div>
    <div style="font-size:11px;">Giờ mở cửa: 19:00 – 24:00 • Hotline: 0941 668 405</div>
  </div>
  <div class="line"></div>
  <div><strong>MÃ ĐƠN:</strong> #${escapeHtml(order.orderCode)}</div>
  <div><strong>Thời gian:</strong> ${escapeHtml(createdStr)}</div>
  <div><strong>Khách hàng:</strong> ${escapeHtml(order.customerName)}</div>
  <div><strong>SĐT:</strong> ${escapeHtml(order.phone)}</div>
  <div><strong>Địa chỉ:</strong> ${escapeHtml(order.address || "Nhận tại quán")}</div>
  ${order.note ? `<div><strong>Ghi chú:</strong> ${escapeHtml(order.note)}</div>` : ""}
  <div><strong>Thanh toán:</strong> ${escapeHtml(order.paymentMethod)} (${
      order.isPaid ? "ĐÃ THANH TOÁN" : "CHƯA THU TIỀN"
    })</div>
  <div class="line"></div>
  <table>
    <tbody>${itemsRowsHtml}</tbody>
  </table>
  <div class="line"></div>
  <div class="total">
    <span>TỔNG CỘNG:</span>
    <span>${escapeHtml(formatVND(order.totalPrice))}</span>
  </div>
  <div class="line"></div>
  <div class="center" style="font-size:11px;margin-top:6px;">
    Cảm ơn bạn đã ủng hộ Trạm Đà Lạt!
  </div>
  <script>
    window.onload = function() {
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  const filteredOrders = orders.filter((o) =>
    statusFilter === "ALL" ? true : o.status === statusFilter
  );

  return (
    <div className="space-y-6">
      {/* Header + Live POS Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-[#A1373B] tracking-wider">
            Quản Lý Đơn Hàng • Màn Hình POS
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Danh Sách Đơn Hàng ({orders.length})
          </h1>
          <p className="text-[11px] font-semibold text-muted mt-0.5">
            Cập nhật lần cuối: {lastUpdatedLabel}{" "}
            {autoPoll ? "• Tự quét đơn mới mỗi 12 giây" : "• Đang tạm dừng quét tự động"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPoll((prev) => !prev)}
            className={`px-3 py-2 rounded-xl border-2 border-ink text-xs font-bold flex items-center gap-1.5 transition-colors ${
              autoPoll
                ? "bg-[#E7F5EC] text-[#1B5E3A]"
                : "bg-paper-card text-muted"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                autoPoll ? "bg-[#2D8A56]" : "bg-ink/30"
              }`}
            />
            <span>{autoPoll ? "POS Tự Nhận Đơn: BẬT" : "POS Tự Nhận: TẮT"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playOrderChime();
            }}
            className={`px-3 py-2 rounded-xl border-2 border-ink text-xs font-bold flex items-center gap-1.5 transition-colors ${
              soundEnabled
                ? "bg-[#FDF4E3] text-[#8C520D]"
                : "bg-paper-card text-muted"
            }`}
            title="Bật / Tắt chuông báo khi có đơn mới"
          >
            {soundEnabled ? (
              <SpeakerHigh weight="duotone" className="w-4 h-4 text-[#EC9D38]" />
            ) : (
              <SpeakerSlash weight="duotone" className="w-4 h-4" />
            )}
            <span>{soundEnabled ? "Chuông: BẬT" : "Chuông: TẮT"}</span>
          </button>

          <button
            type="button"
            onClick={playOrderChime}
            className="px-3 py-2 rounded-xl border-2 border-ink bg-paper-card hover:bg-white text-xs font-bold text-ink transition-colors"
          >
            Thử chuông
          </button>

          <button
            type="button"
            onClick={() => void refreshOrders(false)}
            disabled={isRefreshing}
            className="btn-tactile px-3.5 py-2 rounded-xl border-2 border-ink bg-[#2C6779] hover:bg-[#1E4B59] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
          >
            <ArrowsClockwise
              weight="bold"
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <Link
            href="/admin/notifications"
            className="px-3.5 py-2 rounded-xl border-2 border-ink bg-paper-card hover:bg-[#FDF4E3] text-ink text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <BellRinging weight="duotone" className="w-4 h-4 text-[#A1373B]" />
            <span>Telegram</span>
          </Link>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 border-[#A1373B]/50 bg-[#FAECEC] text-[#7E2930] text-xs font-bold">
          <div className="flex items-center gap-2">
            <WarningCircle weight="duotone" className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Đóng thông báo lỗi"
            className="p-1 rounded-lg hover:bg-ink/10"
          >
            <X weight="bold" className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {statuses.map((st) => {
          const count =
            st.key === "ALL"
              ? orders.length
              : orders.filter((o) => o.status === st.key).length;
          return (
            <button
              key={st.key}
              type="button"
              onClick={() => setStatusFilter(st.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink transition-colors ${
                statusFilter === st.key
                  ? "bg-ink text-[#EC9D38] shadow-xs"
                  : "bg-paper-card text-ink hover:bg-white"
              }`}
            >
              {st.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-paper-card rounded-3xl p-12 text-center text-muted border-2 border-ink">
            Không có đơn hàng nào trong mục này.
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isNew = Boolean(newOrderIds[order.id]);
            return (
              <div
                key={order.id}
                onClick={() => isNew && clearNewHighlight(order.id)}
                className={`bg-paper-card rounded-3xl border-2 shadow-tram-card overflow-hidden hover:shadow-tram transition-shadow ${
                  isNew
                    ? "border-[#EC9D38] ring-2 ring-[#EC9D38]"
                    : "border-ink"
                }`}
              >
                <TramRibbon height="h-1" />
                <div className="p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ink/15">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-xl font-bold text-ink">
                        #{order.orderCode}
                      </span>
                      {isNew && (
                        <span className="px-2 py-0.5 rounded-md bg-[#EC9D38] text-ink border border-ink text-[10px] font-bold uppercase">
                          ĐƠN MỚI
                        </span>
                      )}
                      <span className="text-xs text-muted font-semibold">
                        {new Date(order.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                        className="px-3 py-1.5 rounded-xl border-2 border-ink bg-paper text-xs font-bold uppercase text-ink focus:outline-none cursor-pointer"
                      >
                        <option value="PENDING">Chờ xác nhận</option>
                        <option value="CONFIRMED">Đã xác nhận</option>
                        <option value="PREPARING">Đang pha chế</option>
                        <option value="DELIVERING">Đang giao hàng</option>
                        <option value="COMPLETED">Hoàn tất</option>
                        <option value="CANCELLED">Hủy đơn</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleTogglePaid(order.id, order.isPaid)}
                        disabled={updatingId === order.id}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold uppercase border-2 transition-colors ${
                          order.isPaid
                            ? "bg-[#E7F5EC] border-[#2D8A56] text-[#1B5E3A]"
                            : "bg-[#FDF4E3] border-[#EC9D38] text-[#8C520D]"
                        }`}
                        title="Bấm để chuyển trạng thái thanh toán"
                      >
                        {order.isPaid ? (
                          <>
                            <Check weight="bold" className="w-3.5 h-3.5" />
                            <span>Đã thanh toán</span>
                          </>
                        ) : (
                          <>
                            <X weight="bold" className="w-3.5 h-3.5" />
                            <span>Chưa thanh toán</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePrintReceipt(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-ink bg-paper hover:bg-white text-ink text-xs font-bold transition-colors"
                        title="In hóa đơn K80"
                      >
                        <Printer weight="duotone" className="w-4 h-4 text-[#2C6779]" />
                        <span>In Bill</span>
                      </button>

                      <Link
                        href={`/order/${order.orderCode}`}
                        target="_blank"
                        className="p-2 text-ink hover:text-[#A1373B] border-2 border-ink rounded-xl hover:bg-ink/5 transition-colors"
                        title="Xem trang khách hàng"
                        aria-label="Xem trang khách hàng"
                      >
                        <ArrowUpRight weight="bold" className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-sm text-ink">
                    <div className="md:col-span-5 space-y-1 bg-paper p-3.5 rounded-2xl border border-ink/15 text-xs">
                      <div>
                        <strong>Khách hàng:</strong> {order.customerName}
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
                        <strong>Phương thức:</strong> {order.paymentMethod}
                      </div>
                    </div>

                    <div className="md:col-span-7 space-y-2">
                      <div className="text-xs font-bold uppercase text-muted">
                        Món đặt ({order.items.length}):
                      </div>
                      <div className="space-y-1.5">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-xs p-2.5 bg-paper rounded-xl border border-ink/10"
                          >
                            <span className="font-bold">
                              {item.quantity}x {item.name}
                            </span>
                            <span className="font-bold text-[#A1373B]">
                              {formatVND(item.quantity * item.price)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 flex justify-between items-center text-sm font-bold text-ink border-t border-ink/15">
                        <span>Tổng thu:</span>
                        <span className="font-serif text-lg text-[#A1373B]">
                          {formatVND(order.totalPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
