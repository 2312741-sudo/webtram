import { db, diagnoseDbError } from "@/lib/db";

export interface TelegramNotificationConfig {
  enabled: boolean;
  chatIds: string;
  siteUrl: string;
  includeOrderLink: boolean;
}

export interface DetectedTelegramChat {
  chatId: string;
  title: string;
  type: string;
  username?: string;
}

export interface TelegramOrderItemPayload {
  name: string;
  price: number;
  quantity: number;
  subCategory?: string | null;
}

export interface TelegramOrderPayload {
  orderCode: string;
  customerName: string;
  phone: string;
  address?: string | null;
  note?: string | null;
  totalPrice: number;
  paymentMethod: string;
  items: TelegramOrderItemPayload[];
  createdAt?: string | Date;
}

const SETTING_KEY_TELEGRAM_CONFIG = "telegram_notification_config";
const SETTING_KEY_TELEGRAM_TOKEN = "telegram_bot_token";
const TELEGRAM_API_BASE = "https://api.telegram.org";

export const DEFAULT_TELEGRAM_CONFIG: TelegramNotificationConfig = {
  enabled: false,
  chatIds: process.env.TELEGRAM_CHAT_ID?.trim() || "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://tramdalat.id.vn",
  includeOrderLink: true,
};

export function maskTelegramToken(token: string): string {
  const trimmed = token.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 12) return "••••••";
  return `${trimmed.slice(0, 8)}••••••${trimmed.slice(-4)}`;
}

export function parseChatIds(raw: string): string[] {
  if (!raw || typeof raw !== "string") return [];
  const parts = raw
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter((p) => /^-?\d{4,20}$/.test(p));
  return Array.from(new Set(parts));
}

export function sanitizeSiteUrl(raw: string | undefined | null): string {
  const trimmed = (raw || "").trim().replace(/\/+$/, "");
  if (/^https?:\/\/[a-zA-Z0-9.-]+/i.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_TELEGRAM_CONFIG.siteUrl;
}

export function sanitizeTelegramConfig(
  raw: Partial<TelegramNotificationConfig> | null | undefined
): TelegramNotificationConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_TELEGRAM_CONFIG };
  }

  const parsedIds =
    typeof raw.chatIds === "string"
      ? parseChatIds(raw.chatIds).join(", ")
      : DEFAULT_TELEGRAM_CONFIG.chatIds;

  return {
    enabled:
      typeof raw.enabled === "boolean"
        ? raw.enabled
        : DEFAULT_TELEGRAM_CONFIG.enabled,
    chatIds: parsedIds,
    siteUrl: sanitizeSiteUrl(raw.siteUrl),
    includeOrderLink:
      typeof raw.includeOrderLink === "boolean"
        ? raw.includeOrderLink
        : DEFAULT_TELEGRAM_CONFIG.includeOrderLink,
  };
}

export function escapeTelegramHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatPaymentMethodLabel(method: string): string {
  switch ((method || "").toUpperCase()) {
    case "VIETQR":
      return "VietQR Tự Động";
    case "COD":
      return "Tiền mặt khi nhận hàng (COD)";
    case "ZALO":
      return "Xác nhận qua Zalo";
    case "MESSENGER":
      return "Xác nhận qua Messenger";
    default:
      return method || "Chưa rõ";
  }
}

function formatMoneyVnd(amount: number): string {
  return `${Math.round(Number(amount) || 0).toLocaleString("vi-VN")}đ`;
}

export function formatOrderTelegramHtml(
  order: TelegramOrderPayload,
  isTest = false
): string {
  const timeStr = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(order.createdAt ? new Date(order.createdAt) : new Date());

  const itemLines = (order.items || [])
    .map((item, idx) => {
      const lineTotal = formatMoneyVnd((Number(item.price) || 0) * (Number(item.quantity) || 1));
      return `  ${idx + 1}. <b>${escapeTelegramHtml(item.name)}</b> x${item.quantity} = ${lineTotal}`;
    })
    .join("\n");

  const header = isTest
    ? `<b>[TIN NHẮN THỬ] ĐƠN HÀNG MỚI #${escapeTelegramHtml(order.orderCode)}</b>`
    : `<b>ĐƠN HÀNG MỚI #${escapeTelegramHtml(order.orderCode)}</b>`;

  const lines = [
    header,
    `<i>Thời gian: ${escapeTelegramHtml(timeStr)}</i>`,
    "",
    `<b>Khách hàng:</b> ${escapeTelegramHtml(order.customerName)}`,
    `<b>Điện thoại:</b> <code>${escapeTelegramHtml(order.phone)}</code>`,
    `<b>Địa chỉ:</b> ${escapeTelegramHtml(order.address?.trim() || "Nhận tại quán")}`,
  ];

  if (order.note && order.note.trim()) {
    lines.push(`<b>Ghi chú:</b> ${escapeTelegramHtml(order.note.trim())}`);
  }

  lines.push(
    `<b>Thanh toán:</b> ${escapeTelegramHtml(formatPaymentMethodLabel(order.paymentMethod))}`,
    "",
    "<b>Chi tiết món:</b>",
    itemLines || "  (Không có chi tiết món)",
    "",
    `<b>TỔNG THU: ${formatMoneyVnd(order.totalPrice)}</b>`
  );

  return lines.join("\n");
}

export async function loadTelegramConfig(): Promise<TelegramNotificationConfig> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SETTING_KEY_TELEGRAM_CONFIG },
    });
    if (row?.value) {
      return sanitizeTelegramConfig(JSON.parse(row.value));
    }
  } catch (error) {
    console.warn("Could not load Telegram config from DB, using defaults:", error);
  }
  return { ...DEFAULT_TELEGRAM_CONFIG };
}

export async function saveTelegramConfig(
  cfg: Partial<TelegramNotificationConfig>
): Promise<{ savedToDb: boolean; dbError?: string }> {
  const clean = sanitizeTelegramConfig(cfg);
  try {
    await db.setting.upsert({
      where: { key: SETTING_KEY_TELEGRAM_CONFIG },
      update: { value: JSON.stringify(clean) },
      create: {
        key: SETTING_KEY_TELEGRAM_CONFIG,
        value: JSON.stringify(clean),
      },
    });
    return { savedToDb: true };
  } catch (error) {
    console.warn("Could not persist Telegram config to DB:", error);
    return { savedToDb: false, dbError: diagnoseDbError(error) };
  }
}

export async function getEffectiveTelegramBotToken(): Promise<{
  token: string;
  source: "db" | "env" | "none";
}> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SETTING_KEY_TELEGRAM_TOKEN },
    });
    if (row?.value && row.value.trim()) {
      return { token: row.value.trim(), source: "db" };
    }
  } catch (error) {
    console.warn("Could not read Telegram bot token override from DB:", error);
  }

  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  if (envToken) {
    return { token: envToken, source: "env" };
  }
  return { token: "", source: "none" };
}

export async function saveTelegramBotToken(
  token: string
): Promise<{ savedToDb: boolean; dbError?: string }> {
  const trimmed = token.trim();
  try {
    if (!trimmed) {
      await db.setting.deleteMany({
        where: { key: SETTING_KEY_TELEGRAM_TOKEN },
      });
    } else {
      await db.setting.upsert({
        where: { key: SETTING_KEY_TELEGRAM_TOKEN },
        update: { value: trimmed },
        create: { key: SETTING_KEY_TELEGRAM_TOKEN, value: trimmed },
      });
    }
    return { savedToDb: true };
  } catch (error) {
    console.warn("Could not update Telegram bot token in DB:", error);
    return { savedToDb: false, dbError: diagnoseDbError(error) };
  }
}

export async function detectTelegramChats(botToken: string): Promise<{
  ok: boolean;
  status?: number;
  botName?: string;
  botUsername?: string;
  chats: DetectedTelegramChat[];
  error?: string;
}> {
  const trimmed = botToken.trim();
  if (!trimmed) {
    return {
      ok: false,
      chats: [],
      error: "Chưa có Telegram Bot Token để kiểm tra.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const meRes = await fetch(`${TELEGRAM_API_BASE}/bot${trimmed}/getMe`, {
      method: "GET",
      signal: controller.signal,
    });
    const meJson = (await meRes.json()) as {
      ok?: boolean;
      error_code?: number;
      description?: string;
      result?: { first_name?: string; username?: string };
    };

    if (!meRes.ok || !meJson?.ok) {
      const code = meJson?.error_code || meRes.status;
      return {
        ok: false,
        status: code,
        chats: [],
        error:
          code === 401 || code === 404
            ? "Telegram Bot Token không hợp lệ. Vui lòng kiểm tra lại mã từ @BotFather."
            : meJson?.description || `Không thể xác minh Bot (HTTP ${meRes.status}).`,
      };
    }

    const updatesRes = await fetch(
      `${TELEGRAM_API_BASE}/bot${trimmed}/getUpdates?limit=30`,
      {
        method: "GET",
        signal: controller.signal,
      }
    );
    const updatesJson = (await updatesRes.json()) as {
      ok?: boolean;
      result?: Array<{
        message?: { chat?: any };
        edited_message?: { chat?: any };
        channel_post?: { chat?: any };
        my_chat_member?: { chat?: any };
      }>;
    };

    const chatMap = new Map<string, DetectedTelegramChat>();
    if (updatesJson?.ok && Array.isArray(updatesJson.result)) {
      for (const upd of updatesJson.result) {
        const rawChat =
          upd?.message?.chat ||
          upd?.my_chat_member?.chat ||
          upd?.channel_post?.chat ||
          upd?.edited_message?.chat;
        if (!rawChat || rawChat.id === undefined || rawChat.id === null) continue;
        const chatId = String(rawChat.id);
        const title =
          rawChat.title ||
          [rawChat.first_name, rawChat.last_name].filter(Boolean).join(" ") ||
          rawChat.username ||
          `Chat ${chatId}`;
        chatMap.set(chatId, {
          chatId,
          title,
          type: String(rawChat.type || "group"),
          username: rawChat.username ? String(rawChat.username) : undefined,
        });
      }
    }

    return {
      ok: true,
      status: 200,
      botName: meJson.result?.first_name || "Trạm Order Bot",
      botUsername: meJson.result?.username,
      chats: Array.from(chatMap.values()),
    };
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "AbortError";
    return {
      ok: false,
      chats: [],
      error: isTimeout
        ? "Quá thời gian kết nối tới Telegram API."
        : "Không thể kết nối tới api.telegram.org.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function sendTelegramMessage({
  botToken,
  chatId,
  html,
  inlineButtons,
  timeoutMs = 4500,
}: {
  botToken: string;
  chatId: string;
  html: string;
  inlineButtons?: Array<Array<{ text: string; url: string }>>;
  timeoutMs?: number;
}): Promise<{ ok: boolean; status?: number; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text: html,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    };
    if (inlineButtons && inlineButtons.length > 0) {
      payload.reply_markup = { inline_keyboard: inlineButtons };
    }

    const res = await fetch(
      `${TELEGRAM_API_BASE}/bot${botToken.trim()}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(payload),
      }
    );

    const json = (await res.json()) as {
      ok?: boolean;
      error_code?: number;
      description?: string;
    };

    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        status: json?.error_code || res.status,
        error: json?.description || `HTTP ${res.status}`,
      };
    }

    return { ok: true, status: 200 };
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "AbortError";
    return {
      ok: false,
      error: isTimeout
        ? `Quá thời gian chờ (${timeoutMs}ms)`
        : "Không thể gửi tin nhắn tới Telegram",
    };
  } finally {
    clearTimeout(timer);
  }
}

function buildOrderButtons(orderCode: string, siteUrl: string, includeOrderLink: boolean) {
  if (!includeOrderLink) return undefined;
  const cleanSite = sanitizeSiteUrl(siteUrl);
  return [
    [
      { text: "Xử lý đơn (Admin POS)", url: `${cleanSite}/admin/orders` },
      { text: "Xem trang đơn khách", url: `${cleanSite}/order/${orderCode}` },
    ],
  ];
}

export async function sendTelegramTestMessage({
  botToken,
  chatIds,
  siteUrl,
  includeOrderLink = true,
}: {
  botToken: string;
  chatIds: string;
  siteUrl?: string;
  includeOrderLink?: boolean;
}): Promise<{
  ok: boolean;
  sentCount: number;
  results: Array<{ chatId: string; ok: boolean; error?: string }>;
  error?: string;
}> {
  const token = botToken.trim();
  const ids = parseChatIds(chatIds);

  if (!token) {
    return {
      ok: false,
      sentCount: 0,
      results: [],
      error: "Vui lòng nhập Telegram Bot Token trước khi gửi thử.",
    };
  }
  if (ids.length === 0) {
    return {
      ok: false,
      sentCount: 0,
      results: [],
      error: "Vui lòng nhập hoặc chọn ít nhất 1 Chat ID nhận thông báo.",
    };
  }

  const sampleOrder: TelegramOrderPayload = {
    orderCode: "TEST-8888",
    customerName: "Khách Thử Nghiệm",
    phone: "0941668405",
    address: "09 Hải Thượng, Phường Cam Ly, Đà Lạt",
    note: "Ít ngọt, nhiều đá",
    paymentMethod: "VIETQR",
    totalPrice: 45000,
    items: [
      { name: "Trà Olong - Chanh tươi", quantity: 1, price: 20000 },
      { name: "Sữa bò tươi - Cốm rang", quantity: 1, price: 25000 },
    ],
  };

  const html = formatOrderTelegramHtml(sampleOrder, true);
  const inlineButtons = buildOrderButtons(
    sampleOrder.orderCode,
    siteUrl || DEFAULT_TELEGRAM_CONFIG.siteUrl,
    includeOrderLink
  );

  const results = await Promise.all(
    ids.map(async (chatId) => {
      const res = await sendTelegramMessage({
        botToken: token,
        chatId,
        html,
        inlineButtons,
      });
      return { chatId, ok: res.ok, error: res.error };
    })
  );

  const sentCount = results.filter((r) => r.ok).length;
  return {
    ok: sentCount > 0,
    sentCount,
    results,
    error:
      sentCount === 0
        ? results[0]?.error || "Không gửi được tin nhắn tới Chat ID đã chọn."
        : undefined,
  };
}

export async function sendTelegramOrderNotification(
  order: TelegramOrderPayload
): Promise<{ attempted: boolean; sentCount: number }> {
  try {
    const [config, tokenInfo] = await Promise.all([
      loadTelegramConfig(),
      getEffectiveTelegramBotToken(),
    ]);

    if (!config.enabled || !tokenInfo.token) {
      return { attempted: false, sentCount: 0 };
    }

    const ids = parseChatIds(config.chatIds);
    if (ids.length === 0) {
      return { attempted: false, sentCount: 0 };
    }

    const html = formatOrderTelegramHtml(order, false);
    const inlineButtons = buildOrderButtons(
      order.orderCode,
      config.siteUrl,
      config.includeOrderLink
    );

    const results = await Promise.all(
      ids.map((chatId) =>
        sendTelegramMessage({
          botToken: tokenInfo.token,
          chatId,
          html,
          inlineButtons,
          timeoutMs: 4500,
        })
      )
    );

    const sentCount = results.filter((r) => r.ok).length;
    if (sentCount === 0) {
      console.warn(
        "[TelegramNotifier] Failed to deliver order notification:",
        results.map((r) => r.error || "unknown").join("; ")
      );
    }

    return { attempted: true, sentCount };
  } catch (error) {
    console.warn("[TelegramNotifier] Unexpected notification error:", error);
    return { attempted: false, sentCount: 0 };
  }
}
