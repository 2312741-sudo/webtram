"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Robot,
  X,
  PaperPlaneTilt,
  Plus,
  Minus,
  Check,
  ShoppingBagOpen,
  QrCode,
  Copy,
  ArrowRight,
  SpinnerGap,
  Moped,
  PhoneCall,
  MapPin,
  User,
  NotePencil,
  Money,
  WarningCircle,
  ArrowsClockwise,
} from "@phosphor-icons/react/dist/ssr";
import { useCartStore, type CartItem } from "@/store/useCartStore";
import { formatVND, getOptimizedImageSrc } from "@/lib/utils";
import {
  DEFAULT_AI_CONFIG,
  type ChatApiResponseData,
  type ChatHistoryMessage,
  type ChatOrderDraft,
  type ChatOrderItemDraft,
  type ChatProductSummary,
} from "@/lib/aiConfig";
import {
  DEFAULT_PAYMENT_SETTINGS,
  type PaymentSettings,
} from "@/lib/paymentShared";
import TramRibbon from "./TramRibbon";

interface ConfirmedPaymentInfo {
  bankId?: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  transferPrefix?: string;
  transferContent: string;
  paymentNote?: string;
}

interface ConfirmedOrderInfo {
  orderCode: string;
  totalPrice: number;
  paymentMethod: "VIETQR" | "COD";
  vietQrUrl?: string;
  paymentInfo?: ConfirmedPaymentInfo;
}

interface WidgetOrderDraft extends ChatOrderDraft {
  customerName: string;
  phone: string;
  address: string;
  note: string;
  paymentMethod: "VIETQR" | "COD";
  fromCart?: boolean;
}

interface ChatUiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedProducts?: ChatProductSummary[];
  cartAdditions?: ChatOrderItemDraft[];
  orderDraft?: WidgetOrderDraft | null;
  confirmedOrder?: ConfirmedOrderInfo | null;
  isError?: boolean;
}

function normalizeDraft(
  draft: ChatOrderDraft,
  fromCart = false
): WidgetOrderDraft {
  return {
    customerName: draft.customerName || "",
    phone: draft.phone || "",
    address: draft.address || "",
    note: draft.note || "",
    paymentMethod: draft.paymentMethod === "COD" ? "COD" : "VIETQR",
    items: (draft.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      price: Number(item.price) || 0,
      quantity: Math.max(1, Number(item.quantity) || 1),
      image: item.image || "",
      subCategory: item.subCategory || null,
    })),
    fromCart,
  };
}

function doCartItemsMatch(
  cartItems: CartItem[],
  orderedItems: ChatOrderItemDraft[]
): boolean {
  if (cartItems.length === 0 || cartItems.length !== orderedItems.length) {
    return false;
  }
  return cartItems.every((cartItem) =>
    orderedItems.some(
      (ordered) =>
        ordered.productId === cartItem.id &&
        ordered.quantity === cartItem.quantity
    )
  );
}

function RecommendedProductCard({
  product,
  onAdd,
}: {
  product: ChatProductSummary;
  onAdd: (product: ChatProductSummary) => void;
}) {
  const [added, setAdded] = useState(false);

  const handleClick = () => {
    onAdd(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="flex items-center gap-2.5 p-2 rounded-xl bg-paper border border-ink/20">
      <img
        src={getOptimizedImageSrc(product.image)}
        alt={product.name}
        width={48}
        height={48}
        decoding="async"
        className="w-12 h-12 rounded-lg object-cover border border-ink/15 bg-paper-card shrink-0"
      />
      <div className="flex-1 min-w-0">
        <p className="font-serif font-semibold text-xs text-ink leading-snug line-clamp-2">
          {product.name}
        </p>
        {product.subCategory && (
          <span className="block text-[10px] font-semibold text-[#2C6779] truncate">
            {product.subCategory}
          </span>
        )}
        <span className="block text-xs font-bold text-[#A1373B] mt-0.5">
          {formatVND(product.price)}
        </span>
      </div>
      <button
        type="button"
        onClick={handleClick}
        className={`btn-tactile shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-ink text-[11px] font-bold transition-colors ${
          added
            ? "bg-[#2C6779] text-white"
            : "bg-[#EC9D38] hover:bg-[#D1821F] text-ink shadow-[0_2px_0_#181C1F]"
        }`}
      >
        {added ? (
          <>
            <Check weight="bold" className="w-3.5 h-3.5" />
            <span>Đã thêm</span>
          </>
        ) : (
          <>
            <Plus weight="bold" className="w-3.5 h-3.5" />
            <span>Thêm</span>
          </>
        )}
      </button>
    </div>
  );
}

function InlineOrderConfirmationCard({
  draft,
  confirmedOrder,
  paymentSettings,
  onUpdateDraft,
  onConfirmSuccess,
}: {
  draft: WidgetOrderDraft;
  confirmedOrder?: ConfirmedOrderInfo | null;
  paymentSettings: PaymentSettings;
  onUpdateDraft: (next: WidgetOrderDraft) => void;
  onConfirmSuccess: (
    confirmed: ConfirmedOrderInfo,
    submittedItems: ChatOrderItemDraft[],
    fromCart?: boolean
  ) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copiedContent, setCopiedContent] = useState(false);

  if (confirmedOrder) {
    const bankName =
      confirmedOrder.paymentInfo?.bankName || paymentSettings.bankName;
    const accountNo =
      confirmedOrder.paymentInfo?.accountNo || paymentSettings.accountNo;
    const accountName =
      confirmedOrder.paymentInfo?.accountName || paymentSettings.accountName;
    const transferContent =
      confirmedOrder.paymentInfo?.transferContent ||
      `${paymentSettings.transferPrefix || "TRAM"} ${confirmedOrder.orderCode}`;

    const handleCopyContent = async () => {
      try {
        await navigator.clipboard.writeText(transferContent);
        setCopiedContent(true);
        window.setTimeout(() => setCopiedContent(false), 1800);
      } catch {
        setCopiedContent(false);
      }
    };

    return (
      <div className="bg-[#FDF4E3] border-2 border-ink rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-ink/15">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C6779]">
            <Check weight="bold" className="w-4 h-4 shrink-0" />
            <span>Đặt đơn thành công</span>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-[#2C6779] text-white font-mono text-[11px] font-bold">
            #{confirmedOrder.orderCode}
          </span>
        </div>

        {confirmedOrder.paymentMethod === "VIETQR" &&
        confirmedOrder.vietQrUrl ? (
          <div className="space-y-2.5 text-center">
            <div className="bg-white rounded-xl border border-ink/20 p-2 inline-block mx-auto">
              <img
                src={confirmedOrder.vietQrUrl}
                alt={`Mã VietQR đơn ${confirmedOrder.orderCode}`}
                width={176}
                height={176}
                decoding="async"
                className="w-44 h-44 object-contain"
              />
            </div>

            <div className="bg-paper-card rounded-xl border border-ink/15 p-2.5 text-left space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Ngân hàng:</span>
                <span className="font-bold text-ink text-right">{bankName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Số tài khoản:</span>
                <span className="font-mono font-bold text-ink">{accountNo}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Chủ TK:</span>
                <span className="font-bold text-ink text-right">{accountName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Số tiền:</span>
                <span className="font-bold text-[#A1373B]">
                  {formatVND(confirmedOrder.totalPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-ink/10">
                <span className="text-muted">Nội dung CK:</span>
                <button
                  type="button"
                  onClick={handleCopyContent}
                  className="btn-tactile inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FDF4E3] hover:bg-[#EC9D38]/30 border border-ink/25 font-mono text-[11px] font-bold text-ink transition-colors"
                >
                  <span>{transferContent}</span>
                  {copiedContent ? (
                    <Check weight="bold" className="w-3.5 h-3.5 text-[#2C6779]" />
                  ) : (
                    <Copy weight="bold" className="w-3.5 h-3.5 text-ink" />
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-paper-card rounded-xl border border-ink/15 p-2.5 space-y-1.5 text-xs text-ink">
            <div className="flex items-center gap-1.5 font-bold text-[#2C6779]">
              <Moped weight="duotone" className="w-4 h-4 shrink-0" />
              <span>Thanh toán tiền mặt khi nhận hàng (COD)</span>
            </div>
            <p className="text-muted leading-relaxed">
              Tổng thanh toán:{" "}
              <strong className="text-[#A1373B]">
                {formatVND(confirmedOrder.totalPrice)}
              </strong>
              . Trạm sẽ liên hệ xác nhận trong ít phút.
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-muted pt-0.5">
              <PhoneCall weight="duotone" className="w-3.5 h-3.5 text-[#A1373B]" />
              <span>Hotline hỗ trợ: 0941 668 405</span>
            </div>
          </div>
        )}

        <Link
          href={`/order/${confirmedOrder.orderCode}`}
          className="btn-tactile w-full py-2.5 px-3 bg-[#2C6779] hover:bg-[#1E4B59] text-white text-xs font-bold rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Theo dõi đơn hàng</span>
          <ArrowRight weight="bold" className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  const totalAmount = draft.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const adjustItemQty = (index: number, delta: number) => {
    const nextItems = draft.items
      .map((item, idx) =>
        idx === index ? { ...item, quantity: item.quantity + delta } : item
      )
      .filter((item) => item.quantity > 0);
    onUpdateDraft({ ...draft, items: nextItems });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (draft.items.length === 0) {
      setError("Đơn hàng chưa có món nào.");
      return;
    }
    if (!draft.customerName.trim()) {
      setError("Vui lòng nhập họ tên người nhận.");
      return;
    }
    if (!draft.phone.trim()) {
      setError("Vui lòng nhập số điện thoại để Trạm liên hệ.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: draft.customerName.trim(),
          phone: draft.phone.trim(),
          address: draft.address.trim() || undefined,
          note: draft.note.trim() || undefined,
          paymentMethod: draft.paymentMethod,
          items: draft.items.map((item) => ({
            id: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            subCategory: item.subCategory || null,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Không thể đặt hàng, vui lòng thử lại.");
      }

      const created = json.data;
      onConfirmSuccess(
        {
          orderCode: created.orderCode,
          totalPrice: Number(created.totalPrice) || totalAmount,
          paymentMethod: draft.paymentMethod,
          vietQrUrl: created.vietQrUrl,
          paymentInfo: created.paymentInfo,
        },
        draft.items,
        draft.fromCart
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi đặt đơn."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#FDF4E3] border-2 border-ink rounded-2xl p-3.5 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-ink/15">
        <div className="flex items-center gap-1.5">
          <ShoppingBagOpen weight="duotone" className="w-4 h-4 text-[#A1373B]" />
          <span className="font-serif font-semibold text-xs text-ink uppercase tracking-wide">
            Phiếu xác nhận đơn hàng
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#2C6779]">
          {draft.items.reduce((s, i) => s + i.quantity, 0)} phần
        </span>
      </div>

      {/* Items with - / + adjusters */}
      {draft.items.length === 0 ? (
        <p className="text-xs text-muted py-2 text-center">
          Chưa có món nào trong phiếu. Hãy chọn thêm món từ thực đơn nhé.
        </p>
      ) : (
        <div className="space-y-1.5">
          {draft.items.map((item, idx) => (
            <div
              key={`${item.productId}-${idx}`}
              className="flex items-center justify-between gap-2 bg-paper-card rounded-xl border border-ink/15 px-2.5 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink truncate">
                  {item.name}
                </p>
                <span className="text-[11px] font-semibold text-[#A1373B]">
                  {formatVND(item.price * item.quantity)}
                </span>
              </div>
              <div className="flex items-center border border-ink rounded-lg bg-paper shrink-0">
                <button
                  type="button"
                  onClick={() => adjustItemQty(idx, -1)}
                  className="p-1 text-ink hover:bg-ink/10 transition-colors"
                  aria-label={`Giảm ${item.name}`}
                >
                  <Minus weight="bold" className="w-3 h-3" />
                </button>
                <span className="px-2 text-xs font-bold text-ink tabular-nums">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => adjustItemQty(idx, 1)}
                  className="p-1 text-ink hover:bg-ink/10 transition-colors"
                  aria-label={`Tăng ${item.name}`}
                >
                  <Plus weight="bold" className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Inputs */}
      <div className="space-y-2">
        <div className="relative">
          <User
            weight="duotone"
            className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={draft.customerName}
            onChange={(e) =>
              onUpdateDraft({ ...draft, customerName: e.target.value })
            }
            placeholder="Họ và tên *"
            aria-label="Họ và tên"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-paper-card text-ink placeholder:text-muted/80 rounded-xl border border-ink/25 focus:border-ink focus:outline-none transition-colors"
          />
        </div>

        <div className="relative">
          <PhoneCall
            weight="duotone"
            className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="tel"
            required
            value={draft.phone}
            onChange={(e) => onUpdateDraft({ ...draft, phone: e.target.value })}
            placeholder="Số điện thoại *"
            aria-label="Số điện thoại"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-paper-card text-ink placeholder:text-muted/80 rounded-xl border border-ink/25 focus:border-ink focus:outline-none transition-colors"
          />
        </div>

        <div className="relative">
          <MapPin
            weight="duotone"
            className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={draft.address}
            onChange={(e) =>
              onUpdateDraft({ ...draft, address: e.target.value })
            }
            placeholder="Số nhà, đường hoặc Lấy tại quán"
            aria-label="Địa chỉ nhận hàng"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-paper-card text-ink placeholder:text-muted/80 rounded-xl border border-ink/25 focus:border-ink focus:outline-none transition-colors"
          />
        </div>

        <div className="relative">
          <NotePencil
            weight="duotone"
            className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={draft.note}
            onChange={(e) => onUpdateDraft({ ...draft, note: e.target.value })}
            placeholder="Ghi chú (ít đường, đá riêng...)"
            aria-label="Ghi chú đơn hàng"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-paper-card text-ink placeholder:text-muted/80 rounded-xl border border-ink/25 focus:border-ink focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Payment Method Toggle */}
      <div
        className={`grid gap-2 ${
          paymentSettings.enableVietQR && paymentSettings.enableCOD
            ? "grid-cols-2"
            : "grid-cols-1"
        }`}
      >
        {paymentSettings.enableVietQR && (
          <button
            type="button"
            onClick={() => onUpdateDraft({ ...draft, paymentMethod: "VIETQR" })}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl border text-xs font-bold transition-colors ${
              draft.paymentMethod === "VIETQR"
                ? "bg-[#2C6779] text-white border-ink"
                : "bg-paper-card text-ink border-ink/25 hover:border-ink"
            }`}
          >
            <QrCode weight="duotone" className="w-4 h-4 shrink-0" />
            <span>VietQR</span>
          </button>
        )}
        {(paymentSettings.enableCOD || !paymentSettings.enableVietQR) && (
          <button
            type="button"
            onClick={() => onUpdateDraft({ ...draft, paymentMethod: "COD" })}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl border text-xs font-bold transition-colors ${
              draft.paymentMethod === "COD" || !paymentSettings.enableVietQR
                ? "bg-[#2C6779] text-white border-ink"
                : "bg-paper-card text-ink border-ink/25 hover:border-ink"
            }`}
          >
            <Money weight="duotone" className="w-4 h-4 shrink-0" />
            <span>Tiền mặt COD</span>
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-1.5 text-xs font-medium text-[#7E2930] bg-[#FAECEC] border border-[#A1373B]/40 rounded-xl px-2.5 py-2">
          <WarningCircle weight="fill" className="w-4 h-4 text-[#A1373B] shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-between pt-1 border-t border-ink/15">
        <span className="text-xs font-bold text-ink">Tổng tiền:</span>
        <span className="font-serif text-base font-bold text-[#A1373B]">
          {formatVND(totalAmount)}
        </span>
      </div>

      <button
        type="submit"
        disabled={submitting || draft.items.length === 0}
        className="btn-tactile w-full py-2.5 px-3 bg-[#A1373B] hover:bg-[#7E2930] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-1.5 transition-colors"
      >
        {submitting ? (
          <>
            <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
            <span>Đang tạo đơn...</span>
          </>
        ) : (
          <>
            <Check weight="bold" className="w-4 h-4" />
            <span>Xác nhận đặt hàng</span>
          </>
        )}
      </button>
    </form>
  );
}

export default function AiChatWidget() {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [enabled, setEnabled] = useState(true);

  const [assistantName, setAssistantName] = useState(
    DEFAULT_AI_CONFIG.assistantName
  );
  const [welcomeMessage, setWelcomeMessage] = useState(
    DEFAULT_AI_CONFIG.welcomeMessage
  );
  const [suggestedPrompts, setSuggestedPrompts] = useState<string[]>(
    DEFAULT_AI_CONFIG.suggestedPrompts
  );
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS
  );
  const [hasLoadedConfig, setHasLoadedConfig] = useState(false);

  const [messages, setMessages] = useState<ChatUiMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [addedBatchId, setAddedBatchId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const clearCart = useCartStore((state) => state.clearCart);

  useEffect(() => {
    setMounted(true);
  }, []);

  const cartItems = mounted ? items : [];
  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalCartAmount = cartItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0
  );

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [messages, isSending, isOpen, prefersReducedMotion]);

  const fetchChatConfig = async () => {
    try {
      const [chatRes, payRes] = await Promise.all([
        fetch("/api/chat", { method: "GET" }),
        fetch("/api/payment-settings", { method: "GET" }).catch(() => null),
      ]);

      if (payRes && payRes.ok) {
        const payJson = await payRes.json();
        if (payJson?.success && payJson?.data) {
          setPaymentSettings(payJson.data as PaymentSettings);
        }
      }

      if (!chatRes.ok) return;
      const json = await chatRes.json();
      const cfg = json?.data ?? json;

      if (cfg && cfg.enabled === false) {
        setEnabled(false);
        setIsOpen(false);
        return;
      }
      if (typeof cfg?.assistantName === "string" && cfg.assistantName.trim()) {
        setAssistantName(cfg.assistantName.trim());
      }
      if (
        typeof cfg?.welcomeMessage === "string" &&
        cfg.welcomeMessage.trim()
      ) {
        setWelcomeMessage(cfg.welcomeMessage.trim());
      }
      if (
        Array.isArray(cfg?.suggestedPrompts) &&
        cfg.suggestedPrompts.length > 0
      ) {
        setSuggestedPrompts(
          cfg.suggestedPrompts
            .map((p: unknown) => String(p).trim())
            .filter(Boolean)
        );
      }
    } catch {
      // Keep default config silently if GET /api/chat fails
    } finally {
      setHasLoadedConfig(true);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    if (!hasLoadedConfig) {
      void fetchChatConfig();
    }
    window.setTimeout(() => inputRef.current?.focus(), 120);
  };

  const handleResetChat = () => {
    setMessages([]);
    setInputValue("");
    setAddedBatchId(null);
  };

  const handleAddRecommended = (product: ChatProductSummary) => {
    addItem(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        subCategory: product.subCategory || undefined,
        categoryName: product.categoryName,
      },
      1,
      false
    );
  };

  const handleQuickAddBatch = (
    messageId: string,
    additions: ChatOrderItemDraft[]
  ) => {
    additions.forEach((item) => {
      addItem(
        {
          id: item.productId,
          name: item.name,
          price: item.price,
          image: item.image,
          subCategory: item.subCategory || undefined,
        },
        item.quantity,
        false
      );
    });
    setAddedBatchId(messageId);
    window.setTimeout(() => {
      setAddedBatchId((prev) => (prev === messageId ? null : prev));
    }, 1600);
  };

  const handleOpenOrderFromAdditions = (messageId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        if (msg.orderDraft) return msg;
        return {
          ...msg,
          orderDraft: normalizeDraft({
            items: msg.cartAdditions || [],
          }),
        };
      })
    );
  };

  const handleOpenCartCheckout = () => {
    if (cartItems.length === 0) return;
    const draft = normalizeDraft(
      {
        items: cartItems.map((ci) => ({
          productId: ci.id,
          name: ci.name,
          price: ci.price,
          quantity: ci.quantity,
          image: ci.image,
          subCategory: ci.subCategory || null,
        })),
      },
      true
    );
    setMessages((prev) => [
      ...prev,
      {
        id: `cart-checkout-${Date.now()}`,
        role: "assistant",
        content:
          "Trạm đã chuẩn bị sẵn phiếu đặt hàng từ giỏ của bạn. Bạn kiểm tra lại món và điền thông tin nhận hàng bên dưới nhé!",
        orderDraft: draft,
      },
    ]);
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    const userMsg: ChatUiMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    const requestMessages: ChatHistoryMessage[] = [
      ...messages
        .filter((m) => !m.isError)
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: text },
    ];

    const storeItems = useCartStore.getState().items;
    const liveCartItems = storeItems.length > 0 ? storeItems : cartItems;

    const cartPayload =
      liveCartItems.length > 0
        ? liveCartItems.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            image: item.image,
            subCategory: item.subCategory || null,
          }))
        : undefined;

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: requestMessages,
          cartItems: cartPayload,
        }),
      });

      const json = await res.json();
      if (
        json?.enabled === false ||
        json?.data?.enabled === false ||
        (res.status === 503 &&
          typeof json?.error === "string" &&
          json.error.includes("tạm tắt"))
      ) {
        setEnabled(false);
        setIsOpen(false);
        return;
      }

      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.error || "Trợ lý đang bận một chút, bạn thử lại nhé."
        );
      }

      const payload: ChatApiResponseData = json?.data ?? json;

      const assistantMsg: ChatUiMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content:
          payload.reply ||
          "Mình đã ghi nhận yêu cầu của bạn. Bạn cần Trạm hỗ trợ thêm món nào nữa không?",
        recommendedProducts: Array.isArray(payload.recommendedProducts)
          ? payload.recommendedProducts
          : [],
        cartAdditions: Array.isArray(payload.cartAdditions)
          ? payload.cartAdditions
          : [],
        orderDraft: payload.orderDraft
          ? normalizeDraft(
              payload.orderDraft,
              doCartItemsMatch(liveCartItems, payload.orderDraft.items)
            )
          : null,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : "Không kết nối được với trợ lý Trạm lúc này. Bạn vui lòng thử lại hoặc gọi hotline 0941 668 405 nhé.",
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  if (!enabled) return null;

  return (
    <>
      {/* Floating Launch Button */}
      {!isOpen && (
        <div className="fixed bottom-6 right-4 sm:right-6 z-40 gpu-layer">
          <button
            type="button"
            onClick={handleOpen}
            aria-label="Mở Trợ lý AI Trạm Đà Lạt"
            className="btn-tactile relative flex items-center gap-2.5 px-4 py-3 bg-[#2C6779] hover:bg-[#1E4B59] text-white rounded-full border-2 border-ink shadow-[0_4px_0_#181C1F] transition-colors"
          >
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#EC9D38]"
              aria-hidden="true"
            />
            <Robot weight="duotone" className="w-5 h-5 text-white" />
            <span className="font-serif font-semibold text-xs uppercase tracking-wider hidden sm:inline">
              Trợ lý AI
            </span>
          </button>
        </div>
      )}

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.97 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.97 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
            }
            role="dialog"
            aria-label={assistantName}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] h-[min(620px,82vh)] bg-paper rounded-3xl border-2 border-ink shadow-tram flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="px-4 py-3 bg-[#FDF4E3] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#2C6779] text-white border border-ink flex items-center justify-center shrink-0">
                  <Robot weight="duotone" className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif font-semibold text-sm text-ink truncate leading-tight">
                    {assistantName}
                  </h2>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                    <span
                      className="h-2 w-2 rounded-full bg-[#EC9D38] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">Tư vấn & đặt đơn nhanh</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label="Làm mới cuộc trò chuyện"
                  className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-paper-card hover:bg-paper text-ink border border-ink/20 text-[11px] font-semibold transition-colors"
                >
                  <ArrowsClockwise weight="bold" className="w-3.5 h-3.5" />
                  <span>Làm mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng Trợ lý AI"
                  className="p-1.5 text-ink hover:text-[#A1373B] rounded-lg hover:bg-ink/10 border border-ink/20 transition-colors"
                >
                  <X weight="bold" className="w-4 h-4" />
                </button>
              </div>
            </header>
            <TramRibbon height="h-1" />

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* Welcome Message */}
              <div className="flex flex-col items-start gap-2">
                <div className="max-w-[92%] bg-paper-card border border-ink/20 rounded-2xl rounded-tl-sm p-3 text-[13px] text-ink leading-relaxed whitespace-pre-line">
                  {welcomeMessage}
                </div>

                {messages.length === 0 && suggestedPrompts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {suggestedPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="btn-tactile text-left text-xs font-medium text-ink bg-[#FDF4E3] hover:bg-[#EC9D38]/25 border border-ink/25 px-3 py-1.5 rounded-xl transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Conversation History */}
              {messages.map((msg) => {
                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] bg-[#2C6779] text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line border border-ink/20">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                const hasRecommended =
                  msg.recommendedProducts && msg.recommendedProducts.length > 0;
                const hasAdditions =
                  msg.cartAdditions && msg.cartAdditions.length > 0;

                return (
                  <div
                    key={msg.id}
                    className="flex flex-col items-start gap-2 max-w-[94%]"
                  >
                    <div
                      className={`w-full rounded-2xl rounded-tl-sm p-3 space-y-2.5 border ${
                        msg.isError
                          ? "bg-[#FAECEC] border-[#A1373B]/40 text-[#7E2930]"
                          : "bg-paper-card border-ink/20 text-ink"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {msg.isError && (
                          <WarningCircle
                            weight="fill"
                            className="w-4 h-4 text-[#A1373B] shrink-0 mt-0.5"
                          />
                        )}
                        <p className="text-[13px] leading-relaxed whitespace-pre-line">
                          {msg.content}
                        </p>
                      </div>

                      {hasRecommended && (
                        <div className="space-y-1.5 pt-1">
                          {msg.recommendedProducts!.map((product) => (
                            <RecommendedProductCard
                              key={`${msg.id}-${product.id}`}
                              product={product}
                              onAdd={handleAddRecommended}
                            />
                          ))}
                        </div>
                      )}

                      {hasAdditions && (
                        <div className="bg-[#FDF4E3] border border-ink/20 rounded-xl p-2.5 space-y-2">
                          <div className="text-[11px] font-bold text-[#2C6779]">
                            Món đề xuất thêm nhanh (
                            {msg.cartAdditions!.reduce(
                              (s, i) => s + i.quantity,
                              0
                            )}{" "}
                            phần):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickAddBatch(msg.id, msg.cartAdditions!)
                              }
                              className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EC9D38] hover:bg-[#D1821F] text-ink border border-ink text-[11px] font-bold shadow-[0_2px_0_#181C1F] transition-colors"
                            >
                              {addedBatchId === msg.id ? (
                                <>
                                  <Check weight="bold" className="w-3.5 h-3.5" />
                                  <span>Đã thêm vào giỏ</span>
                                </>
                              ) : (
                                <>
                                  <Plus weight="bold" className="w-3.5 h-3.5" />
                                  <span>Thêm nhanh vào giỏ</span>
                                </>
                              )}
                            </button>

                            {!msg.orderDraft && !msg.confirmedOrder && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenOrderFromAdditions(msg.id)
                                }
                                className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#A1373B] hover:bg-[#7E2930] text-white border border-ink text-[11px] font-bold shadow-[0_2px_0_#181C1F] transition-colors"
                              >
                                <ShoppingBagOpen
                                  weight="duotone"
                                  className="w-3.5 h-3.5"
                                />
                                <span>Đặt đơn ngay</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {msg.orderDraft && (
                        <InlineOrderConfirmationCard
                          draft={msg.orderDraft}
                          confirmedOrder={msg.confirmedOrder}
                          paymentSettings={paymentSettings}
                          onUpdateDraft={(nextDraft) =>
                            setMessages((prev) =>
                              prev.map((m) =>
                                m.id === msg.id
                                  ? { ...m, orderDraft: nextDraft }
                                  : m
                              )
                            )
                          }
                          onConfirmSuccess={(
                            confirmed,
                            submittedItems,
                            fromCart
                          ) => {
                            if (
                              fromCart ||
                              doCartItemsMatch(cartItems, submittedItems)
                            ) {
                              clearCart();
                            }
                            setMessages((prev) =>
                              prev.map((m) =>
                                m.id === msg.id
                                  ? { ...m, confirmedOrder: confirmed }
                                  : m
                              )
                            );
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Typing / Loading Indicator */}
              {isSending && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 bg-paper-card border border-ink/20 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs font-medium text-muted">
                    <SpinnerGap
                      weight="bold"
                      className="w-4 h-4 text-[#2C6779] animate-spin"
                    />
                    <span>Trạm đang soạn câu trả lời...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Checkout From Cart Pill + Input Bar */}
            <div className="border-t-2 border-ink bg-paper-card p-3 space-y-2 shrink-0">
              {totalCartCount > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleOpenCartCheckout}
                    className="btn-tactile w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#FDF4E3] hover:bg-[#EC9D38]/25 border border-ink/30 text-xs font-bold text-ink transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <ShoppingBagOpen
                        weight="duotone"
                        className="w-4 h-4 text-[#A1373B] shrink-0"
                      />
                      <span className="truncate">
                        Đặt hàng từ giỏ ({totalCartCount} món •{" "}
                        {formatVND(totalCartAmount)})
                      </span>
                    </span>
                    <ArrowRight
                      weight="bold"
                      className="w-3.5 h-3.5 text-[#2C6779] shrink-0"
                    />
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(inputValue);
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isSending}
                  placeholder="Hỏi món ngon hoặc nhắn đặt đơn..."
                  aria-label="Nhập tin nhắn cho Trợ lý AI"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-paper text-ink placeholder:text-muted/80 text-xs border border-ink/25 focus:border-ink focus:outline-none disabled:opacity-60 transition-colors"
                />
                <button
                  type="submit"
                  disabled={isSending || !inputValue.trim()}
                  aria-label="Gửi tin nhắn"
                  className="btn-tactile shrink-0 p-2.5 rounded-xl bg-[#2C6779] hover:bg-[#1E4B59] disabled:opacity-50 text-white border-2 border-ink shadow-[0_2px_0_#181C1F] transition-colors"
                >
                  {isSending ? (
                    <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                  ) : (
                    <PaperPlaneTilt weight="fill" className="w-4 h-4" />
                  )}
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
