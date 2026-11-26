"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, X } from "@phosphor-icons/react/dist/ssr";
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

export default function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: OrderData[];
}) {
  const [orders, setOrders] = useState<OrderData[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTogglePaid = async (orderId: string, currentPaid: boolean) => {
    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaid: !currentPaid }),
      });
      const data = await res.json();
      if (data.success) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, isPaid: !currentPaid } : o
          )
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((o) =>
    statusFilter === "ALL" ? true : o.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-[#A1373B] tracking-wider">
            Quản Lý Đơn Hàng
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Danh Sách Đơn Hàng ({orders.length})
          </h1>
        </div>
      </div>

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
              className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink transition-all ${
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
          filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden hover:shadow-tram transition-shadow"
            >
              <TramRibbon height="h-1" />
              <div className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ink/15">
                  <div className="flex items-center gap-3">
                    <span className="font-serif text-xl font-bold text-ink">
                      #{order.orderCode}
                    </span>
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
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold uppercase border-2 transition-all ${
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

                    <Link
                      href={`/order/${order.orderCode}`}
                      target="_blank"
                      className="p-2 text-ink hover:text-[#A1373B] border-2 border-ink rounded-xl hover:bg-ink/5 transition-all"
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
          ))
        )}
      </div>
    </div>
  );
}
