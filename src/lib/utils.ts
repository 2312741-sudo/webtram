import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Rewrite static product PNG/JPG paths to pre-built compact WebP while preserving /uploads and external URLs. */
export function getOptimizedImageSrc(src: string): string {
  if (!src) return src;
  if (src.startsWith("/images/products/") && /\.(png|jpe?g)$/i.test(src)) {
    return src.replace(/\.(png|jpe?g)$/i, ".webp");
  }
  return src;
}

export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
}

export function generateOrderCode(): string {
  const date = new Date();
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const random = Math.floor(1000 + Math.random() * 9000);
  return `TR${d}${m}-${random}`;
}

export const MESSENGER_DIRECT_URL =
  process.env.NEXT_PUBLIC_MESSENGER_URL ||
  "https://www.facebook.com/messages/t/115777478290228";
export const MESSENGER_SHORT_URL = "https://m.me/TramchanhDaLat";
export const FACEBOOK_PAGE_URL =
  process.env.NEXT_PUBLIC_FACEBOOK_PAGE ||
  "https://www.facebook.com/TramchanhDaLat";
export const ZALO_URL =
  process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0941668405";

export const ORDER_STATUS_MAP: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  PENDING: {
    label: "Chờ xác nhận",
    color: "text-[#8C520D]",
    bg: "bg-[#FDF4E3] border-[#EC9D38]/50",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    color: "text-[#1E4B59]",
    bg: "bg-[#E8F1F4] border-[#2C6779]/40",
  },
  PREPARING: {
    label: "Đang pha chế",
    color: "text-[#13343E]",
    bg: "bg-[#DCEAEF] border-[#2C6779]/60",
  },
  DELIVERING: {
    label: "Đang giao hàng",
    color: "text-[#1E4B59]",
    bg: "bg-[#E8F1F4] border-[#2C6779]/50",
  },
  COMPLETED: {
    label: "Hoàn tất",
    color: "text-[#1B5E3A]",
    bg: "bg-[#E7F5EC] border-[#2D8A56]/40",
  },
  CANCELLED: {
    label: "Đã hủy",
    color: "text-[#7E2930]",
    bg: "bg-[#FAECEC] border-[#A1373B]/40",
  },
};
