import { loadProductsWithAvailability } from "@/lib/productAvailability";
import {
  DEFAULT_PAYMENT_SETTINGS,
  loadPaymentSettings,
  type PaymentSettings,
} from "@/lib/paymentConfig";
import {
  AVAILABLE_GEMINI_MODELS,
  DEFAULT_PROVIDER_MODELS,
  type AiProvider,
  type AiTrainingConfig,
  type ChatApiResponseData,
  type ChatAttemptLog,
  type ChatHistoryMessage,
  type ChatOrderDraft,
  type ChatOrderItemDraft,
  type ChatProductSummary,
} from "@/lib/aiConfig";

interface CatalogProduct extends ChatProductSummary {
  isFeatured: boolean;
  unit: string;
}

export interface CartItemInput {
  id?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  subCategory?: string | null;
}

interface GeminiParsedPayload {
  reply?: unknown;
  recommendedProductIds?: unknown;
  cartAdditions?: unknown;
  orderDraft?: unknown;
}

export interface GeminiModelTestResult {
  model: string;
  ok: boolean;
  status?: number;
  message: string;
  error?: string;
  latencyMs: number;
}

const GEMINI_TIMEOUT_MS = 12_000;
const MODEL_TEST_TIMEOUT_MS = 8_000;

export function normalizeVietnamese(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeNormalized(text: string): string[] {
  return normalizeVietnamese(text)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function toProductSummary(product: CatalogProduct): ChatProductSummary {
  return {
    id: product.id,
    name: product.name,
    categoryName: product.categoryName,
    subCategory: product.subCategory ?? null,
    price: product.price,
    multiPrice: product.multiPrice ?? null,
    image: product.image,
    description: product.description ?? null,
  };
}

function toOrderItemDraft(product: CatalogProduct, quantity: number): ChatOrderItemDraft {
  const safeQty = Number.isFinite(quantity) ? Math.max(1, Math.min(99, Math.round(quantity))) : 1;
  return {
    productId: product.id,
    name: product.name,
    price: product.price,
    quantity: safeQty,
    image: product.image,
    subCategory: product.subCategory ?? null,
  };
}

async function loadAvailableCatalog(): Promise<CatalogProduct[]> {
  const { products } = await loadProductsWithAvailability({
    onlyAvailable: true,
  });

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    categoryName: p.categoryName,
    subCategory: p.subCategory || null,
    price: p.price,
    multiPrice: p.multiPrice ?? null,
    image: p.image,
    description: p.description || null,
    isFeatured: Boolean(p.isFeatured),
    unit: p.unit || "Ly/Phần",
  }));
}

function resolveCatalogProduct(
  idOrName: unknown,
  catalog: CatalogProduct[]
): CatalogProduct | null {
  if (typeof idOrName !== "string") return null;
  const raw = idOrName.trim();
  if (!raw) return null;

  // 1. Exact ID match
  const byExactId = catalog.find((p) => p.id === raw);
  if (byExactId) return byExactId;

  // 2. Case-insensitive ID match
  const lower = raw.toLowerCase();
  const byLowerId = catalog.find((p) => p.id.toLowerCase() === lower);
  if (byLowerId) return byLowerId;

  // 3. Normalized exact name match
  const norm = normalizeVietnamese(raw);
  const byNormName = catalog.find((p) => normalizeVietnamese(p.name) === norm);
  if (byNormName) return byNormName;

  // 4. Fuzzy substring / token overlap match on product name
  const queryTokens = tokenizeNormalized(raw);
  if (queryTokens.length === 0) return null;

  let bestProduct: CatalogProduct | null = null;
  let bestScore = 0;

  for (const product of catalog) {
    const pNorm = normalizeVietnamese(product.name);
    if (pNorm.includes(norm) || norm.includes(pNorm)) {
      const score = Math.min(norm.length, pNorm.length) / Math.max(norm.length, pNorm.length) + 0.5;
      if (score > bestScore) {
        bestScore = score;
        bestProduct = product;
      }
      continue;
    }

    const pTokens = tokenizeNormalized(product.name);
    const overlap = queryTokens.filter((t) => pTokens.includes(t)).length;
    if (overlap > 0) {
      const score = overlap / Math.max(queryTokens.length, pTokens.length);
      if (score > bestScore) {
        bestScore = score;
        bestProduct = product;
      }
    }
  }

  return bestScore >= 0.55 ? bestProduct : null;
}

function mergeOrderItems(items: ChatOrderItemDraft[]): ChatOrderItemDraft[] {
  const map = new Map<string, ChatOrderItemDraft>();
  for (const item of items) {
    const existing = map.get(item.productId);
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + item.quantity);
    } else {
      map.set(item.productId, { ...item });
    }
  }
  return Array.from(map.values());
}

function hydrateCartItems(
  cartItems: CartItemInput[] | undefined,
  catalog: CatalogProduct[]
): ChatOrderItemDraft[] {
  if (!cartItems || cartItems.length === 0) return [];
  const mapped: ChatOrderItemDraft[] = [];
  for (const c of cartItems) {
    if (!c || !c.name) continue;
    const safeQty = Math.max(
      1,
      Math.min(99, Math.round(Number(c.quantity) || 1))
    );
    const resolved =
      (c.id ? resolveCatalogProduct(c.id, catalog) : null) ||
      resolveCatalogProduct(c.name, catalog);

    if (resolved) {
      mapped.push(toOrderItemDraft(resolved, safeQty));
    } else {
      mapped.push({
        productId: (c.id && String(c.id).trim()) || String(c.name).trim(),
        name: String(c.name).trim(),
        price: Math.max(0, Number(c.price) || 0),
        quantity: safeQty,
        image: c.image || "/images/products/trachanh.png",
        subCategory: c.subCategory ?? null,
      });
    }
  }
  return mergeOrderItems(mapped);
}

function isPurePaymentFaqMessage(normText: string): boolean {
  return (
    /\b(thanh toan|vietqr|chuyen khoan|cod|tien mat|ngan hang|stk|so tai khoan)\b/.test(
      normText
    ) &&
    /\b(bang cach nao|nhu the nao|nhung gi|hinh thuc nao|co ho tro|ngan hang nao|stk|so tai khoan|nao)\b/.test(
      normText
    ) &&
    !/\b(gio hang|gio|thanh toan don|chot don|dat don|tinh tien)\b/.test(normText)
  );
}

function isCartCheckoutMessage(normText: string): boolean {
  if (isPurePaymentFaqMessage(normText)) return false;
  return /\b(thanh toan|tinh tien|chot don|dat don|dat hang|giao don|giao hang|ship|gio hang|chot gio|len don|dat cac mon trong gio|tra tien)\b/.test(
    normText
  );
}

function isViewCartMessage(normText: string): boolean {
  return /\b(gio hang|trong gio|gio cua minh|gio cua toi|xem gio|kiem tra gio)\b/.test(
    normText
  );
}

function buildSystemPrompt({
  config,
  catalog,
  cartItems,
  paymentSettings,
}: {
  config: AiTrainingConfig;
  catalog: CatalogProduct[];
  cartItems?: CartItemInput[];
  paymentSettings: PaymentSettings;
}): string {
  const qaText =
    config.qaPairs.length > 0
      ? config.qaPairs
          .map((qa, idx) => `${idx + 1}. Hỏi: ${qa.question}\n   Trả lời: ${qa.answer}`)
          .join("\n")
      : "(Chưa có Q&A bổ sung)";

  const catalogLines = catalog
    .map((p) => {
      const priceLabel = p.multiPrice ? `${p.price}đ (${p.multiPrice})` : `${p.price}đ`;
      const parts = [
        `id="${p.id}"`,
        `name="${p.name}"`,
        `category="${p.categoryName}"`,
        p.subCategory ? `subCategory="${p.subCategory}"` : null,
        `price=${priceLabel}`,
        p.description ? `desc="${p.description}"` : null,
      ].filter(Boolean);
      return `- ${parts.join(" | ")}`;
    })
    .join("\n");

  const hydratedCart = hydrateCartItems(cartItems, catalog);
  const cartTotalQty = hydratedCart.reduce((s, i) => s + i.quantity, 0);
  const cartTotalVnd = hydratedCart.reduce((s, i) => s + i.price * i.quantity, 0);

  const cartText =
    hydratedCart.length > 0
      ? [
          ...hydratedCart.map(
            (c) =>
              `- productId="${c.productId}" | name="${c.name}" | quantity=${c.quantity} | unitPrice=${c.price}đ | subtotal=${c.price * c.quantity}đ`
          ),
          `=> Tổng giỏ hàng: ${cartTotalQty} phần = ${cartTotalVnd.toLocaleString("vi-VN")}đ`,
        ].join("\n")
      : "(Giỏ hàng hiện đang trống)";

  const enabledMethods = [
    paymentSettings.enableVietQR
      ? `VietQR (${paymentSettings.bankName} - STK ${paymentSettings.accountNo} - Chủ TK: ${paymentSettings.accountName}, nội dung "${paymentSettings.transferPrefix} <MÃ ĐƠN>")`
      : null,
    paymentSettings.enableCOD ? "Tiền mặt khi nhận hàng (COD)" : null,
    paymentSettings.enableZalo ? "Xác nhận qua Zalo Trạm" : null,
    paymentSettings.enableMessenger ? "Xác nhận qua Messenger Facebook" : null,
  ]
    .filter(Boolean)
    .join("; ");

  return `Bạn là "${config.assistantName}" của Trạm Đà Lạt.

=== TÍNH CÁCH & QUY TẮC ỨNG XỬ ===
${config.persona}

=== KIẾN THỨC QUÁN & VẬN HÀNH ===
${config.knowledgeBase}

=== THÔNG TIN THANH TOÁN HIỆN TẠI (LUÔN ƯU TIÊN THÔNG TIN NÀY) ===
- Ngân hàng nhận VietQR: ${paymentSettings.bankName} (Mã: ${paymentSettings.bankId})
- Số tài khoản: ${paymentSettings.accountNo}
- Chủ tài khoản: ${paymentSettings.accountName}
- Tiền tố nội dung CK: ${paymentSettings.transferPrefix}
- Hình thức đang mở: ${enabledMethods || "Tiền mặt khi nhận hàng (COD)"}
(Nếu có khác biệt về số tài khoản hoặc ngân hàng trong tài liệu cũ, LUÔN sử dụng đúng thông tin thanh toán ở mục này.)

=== CÂU HỎI THƯỜNG GẶP (Q&A ĐÃ HUẤN LUYỆN) ===
${qaText}

=== THỰC ĐƠN HIỆN CÓ (CHỈ ĐƯỢC DÙNG ĐÚNG ID & GIÁ TỪ DANH SÁCH NÀY) ===
${catalogLines}

=== GIỎ HÀNG HIỆN TẠI CỦA KHÁCH ===
${cartText}

=== HỢP ĐỒNG JSON BẮT BUỘC ===
Luôn trả về DUY NHẤT một JSON object hợp lệ (không thêm văn bản ngoài JSON) với cấu trúc:
{
  "reply": "Câu trả lời tiếng Việt ngắn gọn, ấm áp, tự nhiên",
  "recommendedProductIds": ["id-san-pham-1"],
  "cartAdditions": [{ "productId": "id-san-pham-1", "quantity": 1 }],
  "orderDraft": null
}

Quy tắc điền từng trường:
1. "reply": Tiếng Việt thân thiện, xưng "Trạm", gọi khách "bạn". Không tự bịa món hoặc giá sai thực đơn.
2. "recommendedProductIds": Mảng 0 đến 4 ID chính xác có trong THỰC ĐƠN HIỆN CÓ để gợi ý kèm thẻ món cho khách.
3. "cartAdditions": Chỉ điền khi khách yêu cầu rõ ràng thêm món vào giỏ hoặc đặt món (kèm số lượng >= 1). Nếu chỉ hỏi tư vấn, để mảng rỗng [].
4. "orderDraft": Để null nếu khách chưa có ý định đặt hàng ngay. Nếu khách muốn đặt đơn ngay trong chat, điền:
   {
     "customerName": "tên khách nếu có hoặc null",
     "phone": "số điện thoại nếu có hoặc null",
     "address": "địa chỉ giao nếu có hoặc null",
     "note": "ghi chú thêm nếu có hoặc null",
     "paymentMethod": "VIETQR" hoặc "COD" (hoặc null nếu chưa chọn),
     "items": [{ "productId": "id-chinh-xac", "quantity": 1 }]
   }
   Nếu khách thiếu số điện thoại hoặc địa chỉ giao hàng, vẫn tạo "orderDraft" với các món đã chọn và nhắc khéo khách bổ sung/xác nhận ngay trên phiếu đơn trong khung chat.
5. XỬ LÝ GIỎ HÀNG: Nếu GIỎ HÀNG HIỆN TẠI CỦA KHÁCH không trống và khách hỏi xem giỏ hàng, hỏi tổng tiền, hoặc yêu cầu thanh toán/chốt đơn/giao hàng từ giỏ ("thanh toán", "tính tiền", "đặt giỏ hàng", "chốt đơn"):
   - PHẢI đọc chính xác TẤT CẢ món, số lượng và tổng tiền trong GIỎ HÀNG HIỆN TẠI CỦA KHÁCH (tuyệt đối không bỏ sót hay tự đổi món).
   - PHẢI sao chép đầy đủ toàn bộ các món và đúng quantity từ GIỎ HÀNG HIỆN TẠI CỦA KHÁCH vào "orderDraft.items" để hiển thị phiếu thanh toán VietQR/COD ngay trong chat.`;
}

function buildModelChain(config: AiTrainingConfig, provider?: AiProvider): string[] {
  const effectiveProvider: AiProvider =
    provider ?? (config.provider === "gemini" ? "gemini" : "groq");
  const raw = [config.primaryModel, ...(config.fallbackModels || [])]
    .map((m) => (typeof m === "string" ? m.trim() : ""))
    .filter(Boolean);

  const unique = Array.from(new Set(raw));
  if (unique.length > 0) return unique;

  const providerDefaults = DEFAULT_PROVIDER_MODELS[effectiveProvider];
  return [providerDefaults.primaryModel, ...providerDefaults.fallbackModels];
}

function buildGeminiContents(messages: ChatHistoryMessage[]) {
  const recent = messages
    .slice(-10)
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content.trim() }],
    }));

  // Gemini generateContent expects contents to start with a user turn
  const firstUserIdx = recent.findIndex((c) => c.role === "user");
  if (firstUserIdx === -1) return [];
  return recent.slice(firstUserIdx);
}

function buildGroqMessages(systemPrompt: string, messages: ChatHistoryMessage[]) {
  const recent = messages
    .slice(-10)
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: m.content.trim(),
    }));

  if (!recent.some((m) => m.role === "user")) return [];
  return [{ role: "system" as const, content: systemPrompt }, ...recent];
}

function extractJsonText(rawText: string): string {
  // Strip reasoning blocks (e.g. Qwen3 / GPT-OSS <think>...</think>)
  let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) {
    cleaned = fenced[1].trim();
  }
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

function hydrateGeminiPayload(
  parsed: GeminiParsedPayload,
  catalog: CatalogProduct[],
  context?: {
    cartItems?: CartItemInput[];
    lastUserMsg?: string;
  }
): Omit<ChatApiResponseData, "modelUsed" | "mode" | "attempts"> | null {
  if (!parsed || typeof parsed !== "object") return null;
  if (typeof parsed.reply !== "string" || !parsed.reply.trim()) return null;

  const recommendedMap = new Map<string, ChatProductSummary>();
  if (Array.isArray(parsed.recommendedProductIds)) {
    for (const rawId of parsed.recommendedProductIds) {
      if (recommendedMap.size >= 4) break;
      const resolved = resolveCatalogProduct(rawId, catalog);
      if (resolved && !recommendedMap.has(resolved.id)) {
        recommendedMap.set(resolved.id, toProductSummary(resolved));
      }
    }
  }

  const cartAdditionsRaw: ChatOrderItemDraft[] = [];
  if (Array.isArray(parsed.cartAdditions)) {
    for (const entry of parsed.cartAdditions) {
      if (!entry || typeof entry !== "object") continue;
      const item = entry as {
        productId?: unknown;
        id?: unknown;
        name?: unknown;
        quantity?: unknown;
      };
      const resolved = resolveCatalogProduct(
        item.productId ?? item.id ?? item.name,
        catalog
      );
      if (resolved) {
        const qty =
          typeof item.quantity === "number"
            ? item.quantity
            : Number(item.quantity);
        cartAdditionsRaw.push(toOrderItemDraft(resolved, qty));
      }
    }
  }
  const cartAdditions = mergeOrderItems(cartAdditionsRaw);
  const hydratedCart = hydrateCartItems(context?.cartItems, catalog);
  const lastUserMsg = context?.lastUserMsg?.trim() || "";
  const normLastMsg = normalizeVietnamese(lastUserMsg);

  let orderDraft: ChatOrderDraft | null = null;
  if (parsed.orderDraft && typeof parsed.orderDraft === "object") {
    const draftRaw = parsed.orderDraft as Record<string, unknown>;
    const draftItemsRaw: ChatOrderItemDraft[] = [];

    if (Array.isArray(draftRaw.items)) {
      for (const entry of draftRaw.items) {
        if (!entry || typeof entry !== "object") continue;
        const item = entry as {
          productId?: unknown;
          id?: unknown;
          name?: unknown;
          quantity?: unknown;
        };
        const resolved = resolveCatalogProduct(
          item.productId ?? item.id ?? item.name,
          catalog
        );
        if (resolved) {
          const qty =
            typeof item.quantity === "number"
              ? item.quantity
              : Number(item.quantity);
          draftItemsRaw.push(toOrderItemDraft(resolved, qty));
        } else if (
          typeof (item.productId ?? item.id ?? item.name) === "string" &&
          hydratedCart.length > 0
        ) {
          const key = String(item.productId ?? item.id ?? item.name).trim();
          const fromCart = hydratedCart.find(
            (c) =>
              c.productId === key ||
              normalizeVietnamese(c.name) === normalizeVietnamese(key)
          );
          if (fromCart) {
            const qty =
              typeof item.quantity === "number"
                ? item.quantity
                : Number(item.quantity) || fromCart.quantity;
            draftItemsRaw.push({
              ...fromCart,
              quantity: Math.max(1, Math.min(99, Math.round(qty || 1))),
            });
          }
        }
      }
    }

    // If customer wants to checkout cart, prefer hydratedCart if draftItemsRaw dropped items
    const shouldFillFromCart =
      hydratedCart.length > 0 &&
      (draftItemsRaw.length === 0 || isCartCheckoutMessage(normLastMsg));
    const hydratedItems = mergeOrderItems(
      shouldFillFromCart
        ? draftItemsRaw.length >= hydratedCart.length
          ? draftItemsRaw
          : hydratedCart
        : draftItemsRaw.length > 0
          ? draftItemsRaw
          : cartAdditions
    );

    if (hydratedItems.length > 0) {
      const paymentRaw =
        typeof draftRaw.paymentMethod === "string"
          ? draftRaw.paymentMethod.trim().toUpperCase()
          : "";
      const paymentMethod =
        paymentRaw === "VIETQR" || paymentRaw === "COD"
          ? paymentRaw
          : normLastMsg
            ? extractPaymentMethod(normLastMsg)
            : undefined;

      orderDraft = {
        customerName:
          typeof draftRaw.customerName === "string" && draftRaw.customerName.trim()
            ? draftRaw.customerName.trim()
            : extractCustomerName(lastUserMsg),
        phone:
          typeof draftRaw.phone === "string" && draftRaw.phone.trim()
            ? draftRaw.phone.trim()
            : extractPhone(lastUserMsg),
        address:
          typeof draftRaw.address === "string" && draftRaw.address.trim()
            ? draftRaw.address.trim()
            : extractAddress(lastUserMsg),
        note:
          typeof draftRaw.note === "string" && draftRaw.note.trim()
            ? draftRaw.note.trim()
            : undefined,
        paymentMethod,
        items: hydratedItems,
      };
    }
  } else if (
    hydratedCart.length > 0 &&
    normLastMsg &&
    (isCartCheckoutMessage(normLastMsg) || isViewCartMessage(normLastMsg))
  ) {
    orderDraft = {
      customerName: extractCustomerName(lastUserMsg),
      phone: extractPhone(lastUserMsg),
      address: extractAddress(lastUserMsg),
      paymentMethod: extractPaymentMethod(normLastMsg),
      items: hydratedCart,
    };
  }

  // Ensure recommendedProducts includes ordered items if none were explicitly returned
  if (recommendedMap.size === 0 && (orderDraft?.items.length || cartAdditions.length)) {
    const sourceItems = orderDraft?.items ?? cartAdditions;
    for (const item of sourceItems) {
      if (recommendedMap.size >= 4) break;
      const resolved = catalog.find((p) => p.id === item.productId);
      if (resolved) {
        recommendedMap.set(resolved.id, toProductSummary(resolved));
      }
    }
  }

  return {
    reply: parsed.reply.trim(),
    recommendedProducts: Array.from(recommendedMap.values()),
    cartAdditions,
    orderDraft,
  };
}

interface AliasRule {
  alias: string;
  productNameHint: string;
  productIdHint?: string;
}

const PRODUCT_ALIAS_RULES: AliasRule[] = [
  { alias: "tra olong chanh tuoi", productNameHint: "Trà Olong - Chanh tươi", productIdHint: "prod-chanh-1" },
  { alias: "tra chanh tuoi", productNameHint: "Trà Olong - Chanh tươi", productIdHint: "prod-chanh-1" },
  { alias: "olong chanh tuoi", productNameHint: "Trà Olong - Chanh tươi", productIdHint: "prod-chanh-1" },
  { alias: "tra chanh day", productNameHint: "Trà Olong - Chanh dây", productIdHint: "prod-chanh-3" },
  { alias: "chanh day", productNameHint: "Trà Olong - Chanh dây", productIdHint: "prod-chanh-3" },
  { alias: "tra chanh", productNameHint: "Trà Olong - Chanh tươi", productIdHint: "prod-chanh-1" },
  { alias: "tra xoai", productNameHint: "Trà Olong - Xoài", productIdHint: "prod-chanh-2" },
  { alias: "tra qua mong", productNameHint: "Trà Olong - Quả mọng", productIdHint: "prod-chanh-4" },
  { alias: "qua mong", productNameHint: "Trà Olong - Quả mọng", productIdHint: "prod-chanh-4" },
  { alias: "tra mang cau", productNameHint: "Trà Olong - Mãng cầu", productIdHint: "prod-chanh-5" },
  { alias: "mang cau", productNameHint: "Trà Olong - Mãng cầu", productIdHint: "prod-chanh-5" },
  { alias: "tra dao", productNameHint: "Trà Olong - Đào", productIdHint: "prod-chanh-6" },
  { alias: "thach dua", productNameHint: "Thêm thạch dừa / thạch chanh", productIdHint: "prod-chanh-7" },
  { alias: "thach chanh", productNameHint: "Thêm thạch dừa / thạch chanh", productIdHint: "prod-chanh-7" },
  { alias: "banh lan pho mai chay", productNameHint: "Lăn Phô Mai Chảy", productIdHint: "prod-chanh-9" },
  { alias: "banh lan pho mai", productNameHint: "Lăn Phô Mai Chảy", productIdHint: "prod-chanh-9" },
  { alias: "lan pho mai chay", productNameHint: "Lăn Phô Mai Chảy", productIdHint: "prod-chanh-9" },
  { alias: "lan pho mai", productNameHint: "Lăn Phô Mai Chảy", productIdHint: "prod-chanh-9" },
  { alias: "pho mai chay", productNameHint: "Lăn Phô Mai Chảy", productIdHint: "prod-chanh-9" },
  { alias: "banh lan choco chip", productNameHint: "Lăn Choco Chip", productIdHint: "prod-chanh-10" },
  { alias: "banh lan choco", productNameHint: "Lăn Choco Chip", productIdHint: "prod-chanh-10" },
  { alias: "lan choco chip", productNameHint: "Lăn Choco Chip", productIdHint: "prod-chanh-10" },
  { alias: "lan choco", productNameHint: "Lăn Choco Chip", productIdHint: "prod-chanh-10" },
  { alias: "banh lan com deo", productNameHint: "Lăn Cốm dẻo", productIdHint: "prod-chanh-11" },
  { alias: "banh lan com", productNameHint: "Lăn Cốm dẻo", productIdHint: "prod-chanh-11" },
  { alias: "lan com deo", productNameHint: "Lăn Cốm dẻo", productIdHint: "prod-chanh-11" },
  { alias: "banh lan truyen thong", productNameHint: "Lăn Truyền Thống", productIdHint: "prod-chanh-8" },
  { alias: "lan truyen thong", productNameHint: "Lăn Truyền Thống", productIdHint: "prod-chanh-8" },
  { alias: "banh lan", productNameHint: "Lăn Truyền Thống", productIdHint: "prod-chanh-8" },
  { alias: "sua dau nanh hat dieu", productNameHint: "Sữa bò tươi - Đậu nành hạt điều", productIdHint: "prod-sua-1" },
  { alias: "dau nanh hat dieu", productNameHint: "Sữa bò tươi - Đậu nành hạt điều", productIdHint: "prod-sua-1" },
  { alias: "sua dau nanh", productNameHint: "Sữa bò tươi - Đậu nành hạt điều", productIdHint: "prod-sua-1" },
  { alias: "sua bi do dau phong", productNameHint: "Sữa bò tươi - Bí đỏ Đậu phộng", productIdHint: "prod-sua-2" },
  { alias: "sua bi do", productNameHint: "Sữa bò tươi - Bí đỏ Đậu phộng", productIdHint: "prod-sua-2" },
  { alias: "sua com rang", productNameHint: "Sữa bò tươi - Cốm rang", productIdHint: "prod-sua-3" },
  { alias: "com rang", productNameHint: "Sữa bò tươi - Cốm rang", productIdHint: "prod-sua-3" },
  { alias: "tra sua olong matcha", productNameHint: "Trà sữa tươi - Olong matcha", productIdHint: "prod-sua-4" },
  { alias: "tra sua matcha", productNameHint: "Trà sữa tươi - Olong matcha", productIdHint: "prod-sua-4" },
  { alias: "olong matcha", productNameHint: "Trà sữa tươi - Olong matcha", productIdHint: "prod-sua-4" },
  { alias: "matcha", productNameHint: "Trà sữa tươi - Olong matcha", productIdHint: "prod-sua-4" },
  { alias: "tra sua olong gao rang", productNameHint: "Trà sữa tươi - Olong gạo rang", productIdHint: "prod-sua-5" },
  { alias: "tra sua gao rang", productNameHint: "Trà sữa tươi - Olong gạo rang", productIdHint: "prod-sua-5" },
  { alias: "gao rang", productNameHint: "Trà sữa tươi - Olong gạo rang", productIdHint: "prod-sua-5" },
  { alias: "banh tam giac nhan sua", productNameHint: "Tam giác - nhân sữa", productIdHint: "prod-sua-6" },
  { alias: "tam giac nhan sua", productNameHint: "Tam giác - nhân sữa", productIdHint: "prod-sua-6" },
  { alias: "tam giac sua", productNameHint: "Tam giác - nhân sữa", productIdHint: "prod-sua-6" },
  { alias: "banh tam giac nhan pho mai", productNameHint: "Tam giác - nhân phô mai", productIdHint: "prod-sua-7" },
  { alias: "tam giac nhan pho mai", productNameHint: "Tam giác - nhân phô mai", productIdHint: "prod-sua-7" },
  { alias: "tam giac pho mai", productNameHint: "Tam giác - nhân phô mai", productIdHint: "prod-sua-7" },
  { alias: "banh tam giac nhan trung muoi", productNameHint: "Tam giác - nhân trứng muối", productIdHint: "prod-sua-8" },
  { alias: "tam giac nhan trung muoi", productNameHint: "Tam giác - nhân trứng muối", productIdHint: "prod-sua-8" },
  { alias: "tam giac trung muoi", productNameHint: "Tam giác - nhân trứng muối", productIdHint: "prod-sua-8" },
  { alias: "tam giac", productNameHint: "Tam giác - nhân trứng muối", productIdHint: "prod-sua-8" },
  { alias: "banh tart trung", productNameHint: "Bánh tart trứng", productIdHint: "prod-banh-1" },
  { alias: "tart trung", productNameHint: "Bánh tart trứng", productIdHint: "prod-banh-1" },
  { alias: "banh tart chuoi choco", productNameHint: "Bánh tart chuối choco", productIdHint: "prod-banh-2" },
  { alias: "tart chuoi choco", productNameHint: "Bánh tart chuối choco", productIdHint: "prod-banh-2" },
  { alias: "tart chuoi", productNameHint: "Bánh tart chuối choco", productIdHint: "prod-banh-2" },
  { alias: "ca phe kem trung", productNameHint: "Cà phê kem trứng", productIdHint: "prod-banh-6" },
  { alias: "cf kem trung", productNameHint: "Cà phê kem trứng", productIdHint: "prod-banh-6" },
  { alias: "cafe kem trung", productNameHint: "Cà phê kem trứng", productIdHint: "prod-banh-6" },
  { alias: "ca phe sua", productNameHint: "Cà phê sữa", productIdHint: "prod-banh-4" },
  { alias: "cf sua", productNameHint: "Cà phê sữa", productIdHint: "prod-banh-4" },
  { alias: "cafe sua", productNameHint: "Cà phê sữa", productIdHint: "prod-banh-4" },
  { alias: "ca phe den", productNameHint: "Cà phê đen", productIdHint: "prod-banh-3" },
  { alias: "cf den", productNameHint: "Cà phê đen", productIdHint: "prod-banh-3" },
  { alias: "cafe den", productNameHint: "Cà phê đen", productIdHint: "prod-banh-3" },
  { alias: "bac xiu", productNameHint: "Bạc xỉu", productIdHint: "prod-banh-5" },
  { alias: "bo coco", productNameHint: "Bơ coco", productIdHint: "prod-banh-7" },
  { alias: "waffle bo cay cha bong", productNameHint: "Waffle bơ cay chà bông", productIdHint: "prod-banh-8" },
  { alias: "waffle cha bong", productNameHint: "Waffle bơ cay chà bông", productIdHint: "prod-banh-8" },
  { alias: "waffle com deo", productNameHint: "Waffle cốm dẻo", productIdHint: "prod-banh-9" },
  { alias: "waffle com", productNameHint: "Waffle cốm dẻo", productIdHint: "prod-banh-9" },
  { alias: "waffle kem choco", productNameHint: "Waffle kem choco", productIdHint: "prod-banh-10" },
  { alias: "waffle choco", productNameHint: "Waffle kem choco", productIdHint: "prod-banh-10" },
  { alias: "waffle", productNameHint: "Waffle kem choco", productIdHint: "prod-banh-10" },
];

function extractMatchedItemsWithQuantities(
  rawText: string,
  catalog: CatalogProduct[]
): ChatOrderItemDraft[] {
  const normText = normalizeVietnamese(rawText);
  // Build dynamic candidates from catalog + static aliases, sorted longest first
  const candidates: Array<{ phrase: string; product: CatalogProduct }> = [];

  for (const product of catalog) {
    const cleanName = normalizeVietnamese(product.name);
    const noDashName = cleanName.replace(/\s*-\s*/g, " ").replace(/\s+/g, " ").trim();
    candidates.push({ phrase: cleanName, product });
    if (noDashName !== cleanName) {
      candidates.push({ phrase: noDashName, product });
    }
  }

  for (const rule of PRODUCT_ALIAS_RULES) {
    const resolved =
      (rule.productIdHint && catalog.find((p) => p.id === rule.productIdHint)) ||
      resolveCatalogProduct(rule.productNameHint, catalog);
    if (resolved) {
      candidates.push({ phrase: rule.alias, product: resolved });
    }
  }

  // Deduplicate by phrase + sort longest phrase first
  const seenPhrases = new Set<string>();
  const uniqueCandidates = candidates
    .filter((c) => {
      if (!c.phrase || seenPhrases.has(c.phrase)) return false;
      seenPhrases.add(c.phrase);
      return true;
    })
    .sort((a, b) => b.phrase.length - a.phrase.length);

  const occupied: Array<[number, number]> = [];
  const matches: Array<{ index: number; item: ChatOrderItemDraft }> = [];

  for (const { phrase, product } of uniqueCandidates) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-z0-9])(${escaped})(?=$|[^a-z0-9])`, "g");
    let m: RegExpExecArray | null;
    while ((m = regex.exec(normText)) !== null) {
      const start = m.index + m[1].length;
      const end = start + m[2].length;
      const overlaps = occupied.some(([s, e]) => start < e && end > s);
      if (overlaps) continue;

      occupied.push([start, end]);
      const prefix = normText.slice(Math.max(0, start - 24), start);
      const qtyMatch = prefix.match(/(?:^|\s)(\d{1,2})\s*(?:ly|cai|phan|hop|coc|chiec)?\s*$/);
      let quantity = qtyMatch ? Number(qtyMatch[1]) : 1;
      if (!qtyMatch) {
        if (/\b(?:mot|1)\s*(?:ly|cai|phan)?\s*$/.test(prefix)) quantity = 1;
        else if (/\bhai\s*(?:ly|cai|phan)?\s*$/.test(prefix)) quantity = 2;
      }

      matches.push({
        index: start,
        item: toOrderItemDraft(product, quantity),
      });
    }
  }

  matches.sort((a, b) => a.index - b.index);
  return mergeOrderItems(matches.map((m) => m.item));
}

function extractPhone(rawText: string): string | undefined {
  const direct = rawText.match(/0\d{8,10}/);
  if (direct) return direct[0];

  const spaced = rawText.match(/0[\d\s.\-]{8,13}\d/);
  if (spaced) {
    const digits = spaced[0].replace(/\D/g, "");
    if (/^0\d{8,10}$/.test(digits)) return digits;
  }
  return undefined;
}

function extractPaymentMethod(normText: string): "VIETQR" | "COD" | undefined {
  if (/\b(cod|tien mat|tra tien mat|nhan hang tra)\b/.test(normText)) {
    return "COD";
  }
  if (/\b(vietqr|qr|quet ma|chuyen khoan|ck)\b/.test(normText)) {
    return "VIETQR";
  }
  return undefined;
}

function extractAddress(rawText: string): string | undefined {
  const match = rawText.match(
    /(?:địa chỉ|dia chi|giao(?:\s+(?:về|tới|đến|ở|tại))?\s+|ship(?:\s+(?:về|tới|đến|ở|tại))?\s+|(?:ở|tại)\s+)(?:\s*[:\-]?\s*)([^,\n.;]+(?:,\s*[^,\n.;]+)?)/i
  );
  if (!match?.[1]) return undefined;
  let cleaned = match[1]
    .replace(/\b(?:sđt|sdt|điện thoại|phone|cod|vietqr|chuyển khoản)\b.*$/i, "")
    .replace(/0\d{8,10}.*$/, "")
    .trim();
  // Avoid false positives like "giao tận nơi", "giao nhanh", or "ở Đà Lạt" when too generic
  if (cleaned.length < 4) return undefined;
  if (/^(tan noi|nhanh|ngay|da lat|quan|tram|nha|hang)$/i.test(normalizeVietnamese(cleaned))) return undefined;
  return cleaned;
}

function extractCustomerName(rawText: string): string | undefined {
  const match = rawText.match(
    /(?:tên(?:\s+là)?|ten(?:\s+la)?|người nhận|nguoi nhan|mình là|minh la|tôi là|toi la)\s*[:\-]?\s*([^\d,\n.;]{2,40})/i
  );
  if (!match?.[1]) return undefined;
  const cleaned = match[1]
    .replace(/\b(?:sđt|sdt|địa chỉ|dia chi|giao|ship|ở|tại|đặt|mua)\b.*$/i, "")
    .trim();
  return cleaned.length >= 2 ? cleaned : undefined;
}

function findBestQaMatch(
  rawText: string,
  config: AiTrainingConfig
): { qa: AiTrainingConfig["qaPairs"][number]; score: number } | null {
  const queryNorm = normalizeVietnamese(rawText);
  const queryTokens = tokenizeNormalized(rawText);
  if (queryTokens.length === 0 || config.qaPairs.length === 0) return null;

  let best: { qa: AiTrainingConfig["qaPairs"][number]; score: number } | null = null;

  for (const qa of config.qaPairs) {
    const qNorm = normalizeVietnamese(qa.question);
    if (queryNorm === qNorm || (queryNorm.length >= 10 && qNorm.includes(queryNorm))) {
      return { qa, score: 1 };
    }

    const qTokens = tokenizeNormalized(qa.question);
    if (qTokens.length === 0) continue;

    const querySet = new Set(queryTokens);
    const qSet = new Set(qTokens);
    let overlap = 0;
    querySet.forEach((token) => {
      if (qSet.has(token)) overlap++;
    });
    if (overlap === 0) continue;

    const precision = overlap / querySet.size;
    const recall = overlap / qSet.size;
    const f1 = (2 * precision * recall) / (precision + recall);
    if (!best || f1 > best.score) {
      best = { qa, score: f1 };
    }
  }

  return best && best.score >= 0.42 ? best : null;
}

function formatPriceShort(price: number): string {
  return `${price.toLocaleString("vi-VN")}đ`;
}

function runLocalFallbackAssistant({
  messages,
  cartItems,
  config,
  catalog,
  attempts,
  paymentSettings = DEFAULT_PAYMENT_SETTINGS,
}: {
  messages: ChatHistoryMessage[];
  cartItems?: CartItemInput[];
  config: AiTrainingConfig;
  catalog: CatalogProduct[];
  attempts: ChatAttemptLog[];
  paymentSettings?: PaymentSettings;
}): ChatApiResponseData {
  const lastUserMsg =
    [...messages].reverse().find((m) => m.role === "user")?.content?.trim() || "";
  const norm = normalizeVietnamese(lastUserMsg);

  const intentRegex = /\b(dat|mua|order|ship|giao|lay|cho minh|cho toi|chot don|them|thanh toan|tinh tien|chot gio|len don)\b/;
  const hasOrderIntent = intentRegex.test(norm) && !isPurePaymentFaqMessage(norm);
  const matchedOrderItems = extractMatchedItemsWithQuantities(lastUserMsg, catalog);
  const hydratedCart = hydrateCartItems(cartItems, catalog);

  // 1. Order intent with explicitly mentioned products
  if (hasOrderIntent && matchedOrderItems.length > 0) {
    const phone = extractPhone(lastUserMsg);
    const address = extractAddress(lastUserMsg);
    const customerName = extractCustomerName(lastUserMsg);
    const paymentMethod = extractPaymentMethod(norm);

    const summaryText = matchedOrderItems
      .map((i) => `${i.quantity} ${i.name} (${formatPriceShort(i.price * i.quantity)})`)
      .join(", ");

    const missingFields: string[] = [];
    if (!phone) missingFields.push("số điện thoại");
    if (!address) missingFields.push("địa chỉ giao hàng");

    const missingNote =
      missingFields.length > 0
        ? ` Bạn bổ sung giúp Trạm ${missingFields.join(" và ")} hoặc xác nhận trực tiếp trên phiếu đơn ngay bên dưới nhé!`
        : " Trạm đã điền sẵn thông tin đơn bên dưới, bạn kiểm tra và bấm xác nhận đặt đơn nha!";

    return {
      reply: `Trạm đã ghi nhận ${summaryText} vào đơn cho bạn rồi ạ.${missingNote}`,
      recommendedProducts: matchedOrderItems
        .slice(0, 4)
        .map((i) => catalog.find((p) => p.id === i.productId))
        .filter((p): p is CatalogProduct => Boolean(p))
        .map(toProductSummary),
      cartAdditions: matchedOrderItems,
      orderDraft: {
        customerName,
        phone,
        address,
        paymentMethod,
        items: matchedOrderItems,
      },
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  // 1a. Cart inspection / cart checkout BEFORE FAQ/Q&A when user has items in cart
  if (
    hydratedCart.length > 0 &&
    (isCartCheckoutMessage(norm) || isViewCartMessage(norm))
  ) {
    const phone = extractPhone(lastUserMsg);
    const address = extractAddress(lastUserMsg);
    const customerName = extractCustomerName(lastUserMsg);
    const paymentMethod = extractPaymentMethod(norm);
    const totalCartAmount = hydratedCart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const totalQty = hydratedCart.reduce((sum, item) => sum + item.quantity, 0);
    const cartSummary = hydratedCart
      .map(
        (i) =>
          `${i.quantity} ${i.name} (${formatPriceShort(i.price * i.quantity)})`
      )
      .join(", ");

    const missingFields: string[] = [];
    if (!phone) missingFields.push("số điện thoại");
    if (!address) missingFields.push("địa chỉ giao hàng");

    const actionHint =
      missingFields.length > 0
        ? ` Bạn điền thêm ${missingFields.join(" và ")} rồi chọn VietQR hoặc COD trên phiếu ngay bên dưới để hoàn tất thanh toán nhé!`
        : " Trạm đã điền sẵn thông tin và tổng tiền trên phiếu bên dưới, bạn bấm Xác nhận đặt hàng để lấy mã QR thanh toán nhé!";

    return {
      reply: `Giỏ hàng của bạn hiện có ${totalQty} phần: ${cartSummary}. Tổng cộng ${formatPriceShort(
        totalCartAmount
      )}.${actionHint}`,
      recommendedProducts: [],
      cartAdditions: [],
      orderDraft: {
        customerName,
        phone,
        address,
        paymentMethod,
        items: hydratedCart,
      },
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  // 1b. Answer general payment questions with live paymentSettings before static Q&A
  if (
    !hasOrderIntent &&
    /\b(thanh toan|vietqr|chuyen khoan|cod|tien mat|ngan hang|stk|so tai khoan)\b/.test(
      norm
    )
  ) {
    const parts: string[] = [];
    if (paymentSettings.enableVietQR) {
      parts.push(
        `quét mã VietQR tự động (${paymentSettings.bankName} - STK ${paymentSettings.accountNo} - ${paymentSettings.accountName})`
      );
    }
    if (paymentSettings.enableCOD) {
      parts.push("tiền mặt khi nhận hàng (COD)");
    }
    if (paymentSettings.enableZalo || paymentSettings.enableMessenger) {
      parts.push("gửi đơn xác nhận qua Zalo / Messenger");
    }
    return {
      reply: `Trạm hỗ trợ thanh toán qua ${parts.join(", ") || "tiền mặt khi nhận hàng (COD)"} nhé!`,
      recommendedProducts: [],
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  // 2. Check trained Q&A pairs first by token overlap / keyword similarity
  const qaMatch = findBestQaMatch(lastUserMsg, config);
  if (qaMatch) {
    const mentionedInAnswer = extractMatchedItemsWithQuantities(
      `${qaMatch.qa.question} ${qaMatch.qa.answer}`,
      catalog
    );
    const recommendedProducts = mentionedInAnswer
      .slice(0, 4)
      .map((item) => catalog.find((p) => p.id === item.productId))
      .filter((p): p is CatalogProduct => Boolean(p))
      .map(toProductSummary);

    return {
      reply: qaMatch.qa.answer,
      recommendedProducts,
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  // 4. Domain-specific helpful intents
  const pickProducts = (idsOrPredicate: string[] | ((p: CatalogProduct) => boolean)) => {
    const list = Array.isArray(idsOrPredicate)
      ? idsOrPredicate
          .map((id) => catalog.find((p) => p.id === id))
          .filter((p): p is CatalogProduct => Boolean(p))
      : catalog.filter(idsOrPredicate);
    return list.slice(0, 4).map(toProductSummary);
  };

  if (/\b(gio|may gio|mo cua|dong cua|khung gio)\b/.test(norm)) {
    return {
      reply:
        "Trạm Đà Lạt mở cửa từ 19:00 đến 24:00 tất cả các ngày (Thứ 2 – Chủ Nhật, kể cả Lễ Tết) và nhận giao tận nơi nội thành trong 20–40 phút nhé!",
      recommendedProducts: [],
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  if (/\b(chi nhanh|dia chi|o dau|tram nao|cua hang)\b/.test(norm)) {
    return {
      reply:
        "Trạm có 3 chi nhánh tại Đà Lạt (mở 19:00–24:00):\n• Trạm Chanh: 09 Hải Thượng, P. Cam Ly (Trà trái cây & Bánh lăn)\n• Trạm Sữa: 44 Yersin, P. Xuân Hương (Sữa hạt tươi & Bánh tam giác)\n• Trạm Bánh: 46 Yersin, P. Xuân Hương (Cà phê, Bơ Coco & Waffle)",
      recommendedProducts: [],
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  if (/\b(hotline|zalo|sdt|so dien thoai|lien he)\b/.test(norm)) {
    return {
      reply:
        "Bạn có thể liên hệ Hotline / Zalo của Trạm qua số 0941 668 405 để được hỗ trợ nhanh nhất, hoặc đặt món trực tiếp ngay trong khung chat này ạ!",
      recommendedProducts: [],
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  if (/\b(thanh toan|vietqr|chuyen khoan|cod|tien mat|ngan hang)\b/.test(norm)) {
    const parts: string[] = [];
    if (paymentSettings.enableVietQR) {
      parts.push(
        `quét mã VietQR tự động (${paymentSettings.bankName} - ${paymentSettings.accountNo} - ${paymentSettings.accountName})`
      );
    }
    if (paymentSettings.enableCOD) {
      parts.push("tiền mặt khi nhận hàng (COD)");
    }
    if (paymentSettings.enableZalo || paymentSettings.enableMessenger) {
      parts.push("gửi đơn xác nhận qua Zalo / Messenger");
    }
    return {
      reply: `Trạm hỗ trợ thanh toán qua ${parts.join(", ") || "tiền mặt khi nhận hàng (COD)"} nhé!`,
      recommendedProducts: [],
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  if (/\b(lanh|am bung|nong|toi nay|se lanh|mua)\b/.test(norm)) {
    const warmProducts = pickProducts(["prod-sua-1", "prod-sua-3", "prod-chanh-9", "prod-sua-8"]);
    return {
      reply:
        "Trời Đà Lạt tối nay se lạnh, Trạm gợi ý bạn thử Sữa bò tươi - Đậu nành hạt điều hoặc Sữa bò tươi - Cốm rang nóng hổi, ăn kèm Bánh Lăn Phô Mai Chảy hay Tam giác nhân trứng muối là ấm bụng cực kỳ luôn!",
      recommendedProducts: warmProducts.length > 0 ? warmProducts : pickProducts((p) => p.isFeatured),
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  if (/\b(chua|thanh mat|giai nhiet|tra|trai cay)\b/.test(norm)) {
    const teaProducts = pickProducts(["prod-chanh-1", "prod-chanh-4", "prod-chanh-3", "prod-chanh-5"]);
    return {
      reply:
        "Nếu thích vị chua thanh mát giải nhiệt, bạn thử dòng Trà Olong trái cây tươi của Trạm nhé: Chanh tươi, Quả mọng, Chanh dây hoặc Mãng cầu đều dùng trái cây tươi 100%, không siro hương liệu!",
      recommendedProducts:
        teaProducts.length > 0
          ? teaProducts
          : pickProducts((p) => normalizeVietnamese(p.subCategory || "").includes("tra")),
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  if (/\b(ngot|beo|banh|an vat|bo coco|kem)\b/.test(norm)) {
    const sweetProducts = pickProducts(["prod-banh-7", "prod-banh-1", "prod-banh-10", "prod-chanh-9"]);
    return {
      reply:
        "Hội hảo ngọt béo thơm tại Trạm rất chuộng Bơ coco cốt dừa, Bánh tart trứng ngàn lớp, Waffle kem choco và Bánh Lăn Phô Mai Chảy nóng giòn đó ạ!",
      recommendedProducts: sweetProducts.length > 0 ? sweetProducts : pickProducts((p) => p.isFeatured),
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  if (/\b(ban chay|best seller|ngon nhat|de xuat|goi y|noi bat|menu|mon gi)\b/.test(norm)) {
    const featured = pickProducts((p) => p.isFeatured);
    return {
      reply:
        "Các món bán chạy nhất ở Trạm tối nay gồm Trà Olong Chanh tươi, Trà Olong Quả mọng, Sữa Cốm rang, Bơ coco và Bánh Lăn Phô Mai Chảy. Bạn muốn Trạm lên đơn món nào không?",
      recommendedProducts: featured.length > 0 ? featured : catalog.slice(0, 4).map(toProductSummary),
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  // 5. General fallback matching any mentioned products in the message
  if (matchedOrderItems.length > 0) {
    const mentioned = matchedOrderItems
      .slice(0, 4)
      .map((i) => catalog.find((p) => p.id === i.productId))
      .filter((p): p is CatalogProduct => Boolean(p))
      .map(toProductSummary);
    const listText = mentioned.map((p) => `${p.name} (${formatPriceShort(p.price)})`).join(", ");
    return {
      reply: `Trạm đang có ${listText} tươi ngon mỗi tối (19:00–24:00). Nếu bạn muốn đặt giao tận nơi hoặc thêm vào giỏ, cứ nhắn Trạm số lượng nhé!`,
      recommendedProducts: mentioned,
      cartAdditions: [],
      orderDraft: null,
      modelUsed: "local-tram-fallback",
      mode: "fallback",
      attempts,
    };
  }

  const defaultFeatured = pickProducts((p) => p.isFeatured);
  return {
    reply:
      "Chào bạn! Trạm có trà ô long trái cây tươi, sữa hạt nấu nóng, cà phê kem trứng, bơ coco và bánh lăn nướng từ 19:00–24:00. Bạn thích vị thanh mát hay béo ấm để Trạm gợi ý đúng gu nha?",
    recommendedProducts:
      defaultFeatured.length > 0 ? defaultFeatured : catalog.slice(0, 4).map(toProductSummary),
    cartAdditions: [],
    orderDraft: null,
    modelUsed: "local-tram-fallback",
    mode: "fallback",
    attempts,
  };
}

const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";

async function runGroqFailover({
  groqMessages,
  models,
  apiKey,
  catalog,
  attempts,
  cartItems,
  lastUserMsg,
}: {
  groqMessages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  models: string[];
  apiKey: string;
  catalog: CatalogProduct[];
  attempts: ChatAttemptLog[];
  cartItems?: CartItemInput[];
  lastUserMsg?: string;
}): Promise<ChatApiResponseData | null> {
  const callGroqOnce = async (
    model: string,
    useAdvancedJsonMode: boolean,
    signal: AbortSignal
  ) => {
    const isGptOss = model.startsWith("openai/gpt-oss-");
    const payload: Record<string, unknown> = {
      model,
      messages: groqMessages,
      temperature: 0.35,
    };

    if (useAdvancedJsonMode) {
      if (isGptOss) {
        payload.max_completion_tokens = 2048;
        payload.reasoning_effort = "low";
      } else {
        payload.max_tokens = 1536;
      }
      payload.response_format = { type: "json_object" };
    } else {
      payload.max_tokens = 1536;
    }

    return fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal,
      body: JSON.stringify(payload),
    });
  };

  for (const model of models) {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    try {
      let res = await callGroqOnce(model, true, controller.signal);

      if (!res.ok && res.status === 400) {
        let firstErrText = "";
        try {
          firstErrText = await res.text();
        } catch {
          firstErrText = "";
        }
        if (
          /response_format|json_validate_failed|json mode|reasoning_effort|max_completion_tokens/i.test(
            firstErrText
          )
        ) {
          res = await callGroqOnce(model, false, controller.signal);
        } else {
          const latencyMs = Date.now() - startedAt;
          let parsedErr = `HTTP ${res.status}`;
          try {
            const errJson = JSON.parse(firstErrText) as {
              error?: { message?: string };
            };
            if (errJson?.error?.message) {
              parsedErr = `${res.status}: ${errJson.error.message.slice(0, 140)}`;
            }
          } catch {
            if (firstErrText) {
              parsedErr = `${res.status}: ${firstErrText.slice(0, 140)}`;
            }
          }
          console.warn(`[GroqChat] Model ${model} failed: ${parsedErr}`);
          attempts.push({
            model,
            ok: false,
            status: res.status,
            error: parsedErr,
            latencyMs,
          });
          continue;
        }
      }

      const latencyMs = Date.now() - startedAt;

      if (!res.ok) {
        let shortErr = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          if (errJson?.error?.message) {
            shortErr = `${res.status}: ${errJson.error.message.slice(0, 140)}`;
          }
        } catch {
          // ignore non-JSON error body
        }
        console.warn(`[GroqChat] Model ${model} failed: ${shortErr}`);
        attempts.push({
          model,
          ok: false,
          status: res.status,
          error: shortErr,
          latencyMs,
        });
        continue;
      }

      const data = (await res.json()) as {
        choices?: Array<{
          message?: { content?: string | null };
        }>;
      };

      const rawText = data?.choices?.[0]?.message?.content?.trim() || "";
      if (!rawText) {
        console.warn(`[GroqChat] Model ${model} returned empty text`);
        attempts.push({
          model,
          ok: false,
          status: res.status,
          error: "Empty response text",
          latencyMs,
        });
        continue;
      }

      let parsed: GeminiParsedPayload;
      try {
        parsed = JSON.parse(extractJsonText(rawText)) as GeminiParsedPayload;
      } catch {
        console.warn(`[GroqChat] Model ${model} returned invalid JSON`);
        attempts.push({
          model,
          ok: false,
          status: res.status,
          error: "Invalid JSON output",
          latencyMs,
        });
        continue;
      }

      const hydrated = hydrateGeminiPayload(parsed, catalog, {
        cartItems,
        lastUserMsg,
      });
      if (!hydrated) {
        console.warn(`[GroqChat] Model ${model} JSON failed schema validation`);
        attempts.push({
          model,
          ok: false,
          status: res.status,
          error: "Invalid response schema",
          latencyMs,
        });
        continue;
      }

      attempts.push({ model, ok: true, status: res.status, latencyMs });
      return {
        ...hydrated,
        modelUsed: model,
        mode: "groq",
        attempts,
      };
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      const errMsg =
        error instanceof Error && error.name === "AbortError"
          ? `Timeout (${GEMINI_TIMEOUT_MS}ms)`
          : error instanceof Error
            ? error.message.slice(0, 140)
            : "Unknown fetch error";
      console.warn(`[GroqChat] Model ${model} error: ${errMsg}`);
      attempts.push({ model, ok: false, error: errMsg, latencyMs });
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export async function runChatCompletion({
  messages,
  cartItems,
  config,
  apiKey = "",
  groqApiKey,
  geminiApiKey,
}: {
  messages: ChatHistoryMessage[];
  cartItems?: CartItemInput[];
  config: AiTrainingConfig;
  apiKey?: string;
  groqApiKey?: string;
  geminiApiKey?: string;
}): Promise<ChatApiResponseData> {
  const [catalog, paymentSettings] = await Promise.all([
    loadAvailableCatalog(),
    loadPaymentSettings(),
  ]);
  const attempts: ChatAttemptLog[] = [];
  const lastUserMsg =
    [...messages].reverse().find((m) => m.role === "user")?.content?.trim() || "";
  const provider: AiProvider = config.provider === "gemini" ? "gemini" : "groq";
  const effectiveKey =
    provider === "groq"
      ? (groqApiKey ?? apiKey).trim()
      : (geminiApiKey ?? apiKey).trim();

  if (!effectiveKey) {
    return runLocalFallbackAssistant({
      messages,
      cartItems,
      config,
      catalog,
      attempts,
      paymentSettings,
    });
  }

  const systemPrompt = buildSystemPrompt({
    config,
    catalog,
    cartItems,
    paymentSettings,
  });
  const models = buildModelChain(config, provider);

  if (provider === "groq") {
    const groqMessages = buildGroqMessages(systemPrompt, messages);
    if (groqMessages.length === 0) {
      return runLocalFallbackAssistant({
        messages,
        cartItems,
        config,
        catalog,
        attempts,
        paymentSettings,
      });
    }

    const groqResult = await runGroqFailover({
      groqMessages,
      models,
      apiKey: effectiveKey,
      catalog,
      attempts,
      cartItems,
      lastUserMsg,
    });
    if (groqResult) {
      return groqResult;
    }

    return runLocalFallbackAssistant({
      messages,
      cartItems,
      config,
      catalog,
      attempts,
      paymentSettings,
    });
  }

  const contents = buildGeminiContents(messages);
  if (contents.length === 0) {
    return runLocalFallbackAssistant({
      messages,
      cartItems,
      config,
      catalog,
      attempts,
      paymentSettings,
    });
  }

  const trimmedKey = effectiveKey;

  const responseSchema = {
    type: "OBJECT",
    properties: {
      reply: { type: "STRING" },
      recommendedProductIds: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
      cartAdditions: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            productId: { type: "STRING" },
            quantity: { type: "INTEGER" },
          },
          required: ["productId", "quantity"],
        },
      },
      orderDraft: {
        type: "OBJECT",
        nullable: true,
        properties: {
          customerName: { type: "STRING", nullable: true },
          phone: { type: "STRING", nullable: true },
          address: { type: "STRING", nullable: true },
          note: { type: "STRING", nullable: true },
          paymentMethod: {
            type: "STRING",
            enum: ["VIETQR", "COD"],
            nullable: true,
          },
          items: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                productId: { type: "STRING" },
                quantity: { type: "INTEGER" },
              },
              required: ["productId", "quantity"],
            },
          },
        },
        required: ["items"],
      },
    },
    required: ["reply", "recommendedProductIds", "cartAdditions"],
  };

  for (const model of models) {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1024,
            responseMimeType: "application/json",
            responseSchema,
          },
        }),
      });

      const latencyMs = Date.now() - startedAt;

      if (!res.ok) {
        let shortErr = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          if (errJson?.error?.message) {
            shortErr = `${res.status}: ${errJson.error.message.slice(0, 140)}`;
          }
        } catch {
          // ignore non-JSON error body
        }
        console.warn(`[GeminiChat] Model ${model} failed: ${shortErr}`);
        attempts.push({ model, ok: false, status: res.status, error: shortErr, latencyMs });
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("")
          .trim() || "";

      if (!rawText) {
        console.warn(`[GeminiChat] Model ${model} returned empty text`);
        attempts.push({
          model,
          ok: false,
          status: res.status,
          error: "Empty response text",
          latencyMs,
        });
        continue;
      }

      let parsed: GeminiParsedPayload;
      try {
        parsed = JSON.parse(extractJsonText(rawText)) as GeminiParsedPayload;
      } catch {
        console.warn(`[GeminiChat] Model ${model} returned invalid JSON`);
        attempts.push({
          model,
          ok: false,
          status: res.status,
          error: "Invalid JSON output",
          latencyMs,
        });
        continue;
      }

      const hydrated = hydrateGeminiPayload(parsed, catalog, {
        cartItems,
        lastUserMsg,
      });
      if (!hydrated) {
        console.warn(`[GeminiChat] Model ${model} JSON failed schema validation`);
        attempts.push({
          model,
          ok: false,
          status: res.status,
          error: "Invalid response schema",
          latencyMs,
        });
        continue;
      }

      attempts.push({ model, ok: true, status: res.status, latencyMs });
      return {
        ...hydrated,
        modelUsed: model,
        mode: "gemini",
        attempts,
      };
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      const errMsg =
        error instanceof Error && error.name === "AbortError"
          ? `Timeout (${GEMINI_TIMEOUT_MS}ms)`
          : error instanceof Error
            ? error.message.slice(0, 140)
            : "Unknown fetch error";
      console.warn(`[GeminiChat] Model ${model} error: ${errMsg}`);
      attempts.push({ model, ok: false, error: errMsg, latencyMs });
    } finally {
      clearTimeout(timer);
    }
  }

  return runLocalFallbackAssistant({
    messages,
    cartItems,
    config,
    catalog,
    attempts,
    paymentSettings,
  });
}

export async function testGroqModels(
  models: string[],
  apiKey: string
): Promise<GeminiModelTestResult[]> {
  const uniqueModels = Array.from(
    new Set(models.map((m) => (typeof m === "string" ? m.trim() : "")).filter(Boolean))
  );
  const trimmedKey = apiKey.trim();

  if (!trimmedKey) {
    return uniqueModels.map((model) => ({
      model,
      ok: false,
      message: "Chưa có Groq API key để kiểm tra.",
      error: "Chưa có Groq API key để kiểm tra.",
      latencyMs: 0,
    }));
  }

  return Promise.all(
    uniqueModels.map(async (model): Promise<GeminiModelTestResult> => {
      const startedAt = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), MODEL_TEST_TIMEOUT_MS);

      try {
        const isGptOss = model.startsWith("openai/gpt-oss-");
        const pingPayload: Record<string, unknown> = {
          model,
          messages: [{ role: "user", content: "Reply with OK" }],
          temperature: 0,
          ...(isGptOss
            ? { max_completion_tokens: 64, reasoning_effort: "low" }
            : { max_tokens: 16 }),
        };

        const res = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${trimmedKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify(pingPayload),
        });

        const latencyMs = Date.now() - startedAt;

        if (!res.ok) {
          let detail = `HTTP ${res.status}`;
          try {
            const errJson = (await res.json()) as { error?: { message?: string } };
            if (errJson?.error?.message) {
              detail = errJson.error.message.slice(0, 160);
            }
          } catch {
            // ignore non-JSON error body
          }
          const message =
            res.status === 401
              ? `API Key Groq không hợp lệ (401): ${detail}`
              : res.status === 429
                ? `Quá giới hạn tạm thời (429): ${detail}`
                : detail;
          return {
            model,
            ok: false,
            status: res.status,
            message,
            error: message,
            latencyMs,
          };
        }

        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string | null } }>;
        };
        const text = data?.choices?.[0]?.message?.content?.trim() || "";

        return {
          model,
          ok: true,
          status: res.status,
          message: text ? `Kết nối Groq thành công (${text.slice(0, 40)})` : "Kết nối Groq thành công",
          latencyMs,
        };
      } catch (error) {
        const latencyMs = Date.now() - startedAt;
        const message =
          error instanceof Error && error.name === "AbortError"
            ? `Quá thời gian chờ (${MODEL_TEST_TIMEOUT_MS}ms)`
            : error instanceof Error
              ? error.message.slice(0, 160)
              : "Lỗi kết nối tới Groq API";
        return { model, ok: false, message, error: message, latencyMs };
      } finally {
        clearTimeout(timer);
      }
    })
  );
}

export async function testGeminiModels(
  models: string[],
  apiKey: string
): Promise<GeminiModelTestResult[]> {
  const uniqueModels = Array.from(
    new Set(models.map((m) => (typeof m === "string" ? m.trim() : "")).filter(Boolean))
  );
  const trimmedKey = apiKey.trim();

  if (!trimmedKey) {
    return uniqueModels.map((model) => ({
      model,
      ok: false,
      message: "Chưa có Gemini API key để kiểm tra.",
      error: "Chưa có Gemini API key để kiểm tra.",
      latencyMs: 0,
    }));
  }

  return Promise.all(
    uniqueModels.map(async (model): Promise<GeminiModelTestResult> => {
      const startedAt = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), MODEL_TEST_TIMEOUT_MS);

      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: "Trả lời OK" }] }],
            generationConfig: {
              maxOutputTokens: 16,
              temperature: 0,
            },
          }),
        });

        const latencyMs = Date.now() - startedAt;

        if (!res.ok) {
          let message = `HTTP ${res.status}`;
          try {
            const errJson = (await res.json()) as { error?: { message?: string } };
            if (errJson?.error?.message) {
              message = errJson.error.message.slice(0, 160);
            }
          } catch {
            // ignore non-JSON error body
          }
          return {
            model,
            ok: false,
            status: res.status,
            message,
            error: message,
            latencyMs,
          };
        }

        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || "")
            .join("")
            .trim() || "";

        return {
          model,
          ok: true,
          status: res.status,
          message: text ? text.slice(0, 80) : "OK",
          latencyMs,
        };
      } catch (error) {
        const latencyMs = Date.now() - startedAt;
        const message =
          error instanceof Error && error.name === "AbortError"
            ? `Quá thời gian chờ (${MODEL_TEST_TIMEOUT_MS}ms)`
            : error instanceof Error
              ? error.message.slice(0, 160)
              : "Lỗi kết nối tới Gemini API";
        return { model, ok: false, message, error: message, latencyMs };
      } finally {
        clearTimeout(timer);
      }
    })
  );
}
