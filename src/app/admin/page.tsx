import React from "react";
import Link from "next/link";
import {
  CurrencyCircleDollar,
  ShoppingBagOpen,
  Clock,
  Coffee,
  Bank,
  BellRinging,
  ArrowRight,
  TrendUp,
} from "@phosphor-icons/react/dist/ssr";
import { db } from "@/lib/db";
import { formatVND, ORDER_STATUS_MAP } from "@/lib/utils";
import TramRibbon from "@/components/TramRibbon";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  let totalOrders = 0;
  let pendingOrders = 0;
  let processingOrders = 0;
  let totalProducts = 0;
  let recentOrders: any[] = [];
  let completedList: any[] = [];

  try {
    const res = await Promise.all([
      db.order.count(),
      db.order.count({ where: { status: "PENDING" } }),
      db.order.count({
        where: { status: { in: ["CONFIRMED", "PREPARING", "DELIVERING"] } },
      }),
      db.order.count({ where: { status: "COMPLETED" } }),
      db.product.count(),
      db.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
      db.order.findMany({
        where: { status: "COMPLETED" },
        select: { totalPrice: true },
      }),
    ]);
    totalOrders = res[0];
    pendingOrders = res[1];
    processingOrders = res[2];
    totalProducts = res[4];
    recentOrders = res[5];
    completedList = res[6];
  } catch (error) {
    console.warn("Could not query DB on AdminDashboardPage:", error);
  }

  const totalRevenue = completedList.reduce((sum, o) => sum + (o?.totalPrice || 0), 0);

  const stats = [
    {
      label: "Doanh Thu Đã Thu",
      value: formatVND(totalRevenue),
      icon: CurrencyCircleDollar,
      color: "text-[#1B5E3A] bg-[#E7F5EC] border-[#2D8A56]/40",
    },
    {
      label: "Đơn Chờ Xác Nhận",
      value: pendingOrders,
      icon: Clock,
      color: "text-[#8C520D] bg-[#FDF4E3] border-[#EC9D38]/60",
      highlight: pendingOrders > 0,
    },
    {
      label: "Đơn Đang Thực Hiện",
      value: processingOrders,
      icon: ShoppingBagOpen,
      color: "text-[#1E4B59] bg-[#E8F1F4] border-[#2C6779]/40",
    },
    {
      label: "Tổng Món Thực Đơn",
      value: totalProducts,
      icon: Coffee,
      color: "text-[#7E2930] bg-[#FAECEC] border-[#A1373B]/40",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-[#A1373B] tracking-wider">
            Bảng Điều Khiển
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Tổng Quan Hoạt Động Trạm
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/orders"
            className="btn-tactile px-4 py-2.5 bg-[#A1373B] hover:bg-[#7E2930] text-white rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_2px_0_#181C1F] flex items-center gap-1.5"
          >
            <ShoppingBagOpen weight="duotone" className="w-4 h-4" />
            <span>Xem Đơn Hàng</span>
          </Link>
          <Link
            href="/admin/products"
            className="btn-tactile px-4 py-2.5 bg-paper-card hover:bg-white text-ink rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_2px_0_#181C1F] flex items-center gap-1.5"
          >
            <Coffee weight="duotone" className="w-4 h-4 text-[#2C6779]" />
            <span>Quản Lý Món</span>
          </Link>
          <Link
            href="/admin/payment"
            className="btn-tactile px-4 py-2.5 bg-paper-card hover:bg-white text-ink rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_2px_0_#181C1F] flex items-center gap-1.5"
          >
            <Bank weight="duotone" className="w-4 h-4 text-[#EC9D38]" />
            <span>TK Thanh Toán</span>
          </Link>
          <Link
            href="/admin/notifications"
            className="btn-tactile px-4 py-2.5 bg-paper-card hover:bg-white text-ink rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_2px_0_#181C1F] flex items-center gap-1.5"
          >
            <BellRinging weight="duotone" className="w-4 h-4 text-[#2C6779]" />
            <span>Báo Đơn Telegram</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <div
              key={st.label}
              className={`bg-paper-card rounded-2xl p-5 border-2 border-ink shadow-tram-card flex items-center justify-between ${
                st.highlight ? "ring-2 ring-[#EC9D38]" : ""
              }`}
            >
              <div>
                <div className="text-xs font-bold text-muted mb-1">{st.label}</div>
                <div className="font-serif text-2xl font-bold text-ink">
                  {st.value}
                </div>
              </div>
              <div className={`p-3 rounded-xl border ${st.color}`}>
                <Icon weight="duotone" className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Orders Section */}
      <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
        <TramRibbon height="h-1" />
        <div className="p-6 border-b border-ink/15 flex items-center justify-between bg-[#FDF4E3]">
          <div className="flex items-center gap-2">
            <TrendUp weight="duotone" className="w-5 h-5 text-[#A1373B]" />
            <h2 className="font-serif text-lg font-semibold text-ink uppercase">
              Đơn Hàng Gần Đây
            </h2>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-[#A1373B] hover:underline flex items-center gap-1"
          >
            <span>Tất cả đơn ({totalOrders})</span>
            <ArrowRight weight="bold" className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-12 text-center text-muted text-sm">
            Chưa có đơn hàng nào được ghi nhận.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-ink">
              <thead className="bg-paper border-b border-ink/15 text-xs font-bold uppercase text-ink/75">
                <tr>
                  <th className="py-3.5 px-4">Mã Đơn</th>
                  <th className="py-3.5 px-4">Khách Hàng</th>
                  <th className="py-3.5 px-4">Số Điện Thoại</th>
                  <th className="py-3.5 px-4">Món Đặt</th>
                  <th className="py-3.5 px-4">Tổng Tiền</th>
                  <th className="py-3.5 px-4">Trạng Thái</th>
                  <th className="py-3.5 px-4 text-right">Chi Tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 font-medium">
                {recentOrders.map((order) => {
                  const statusInfo = ORDER_STATUS_MAP[order.status] || {
                    label: order.status,
                    color: "text-ink",
                    bg: "bg-ink/10 border-ink/20",
                  };

                  return (
                    <tr key={order.id} className="hover:bg-paper/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#A1373B]">
                        #{order.orderCode}
                      </td>
                      <td className="py-3.5 px-4 font-bold">{order.customerName}</td>
                      <td className="py-3.5 px-4">{order.phone}</td>
                      <td className="py-3.5 px-4 text-xs text-muted max-w-[200px] truncate">
                        {order.items?.map((i: any) => `${i.name} (x${i.quantity})`).join(", ") || "-"}
                      </td>
                      <td className="py-3.5 px-4 font-bold">
                        {formatVND(order.totalPrice)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg border text-[11px] font-bold uppercase ${statusInfo.bg} ${statusInfo.color}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/order/${order.orderCode}`}
                          target="_blank"
                          className="text-xs font-bold text-[#2C6779] hover:underline"
                        >
                          Xem
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
