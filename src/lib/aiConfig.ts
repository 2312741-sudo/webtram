import { db, diagnoseDbError } from "@/lib/db";

export type AiProvider = "groq" | "gemini";

export interface AiQaItem {
  id: string;
  question: string;
  answer: string;
}

export interface AiTrainingConfig {
  enabled: boolean;
  provider: AiProvider;
  assistantName: string;
  welcomeMessage: string;
  primaryModel: string;
  fallbackModels: string[];
  persona: string;
  knowledgeBase: string;
  qaPairs: AiQaItem[];
  suggestedPrompts: string[];
}

export interface ChatHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatOrderItemDraft {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  subCategory?: string | null;
}

export interface ChatOrderDraft {
  customerName?: string;
  phone?: string;
  address?: string;
  note?: string;
  paymentMethod?: "VIETQR" | "COD";
  items: ChatOrderItemDraft[];
}

export interface ChatProductSummary {
  id: string;
  name: string;
  categoryName: string;
  subCategory?: string | null;
  price: number;
  multiPrice?: string | null;
  image: string;
  description?: string | null;
}

export interface ChatAttemptLog {
  model: string;
  ok: boolean;
  status?: number;
  error?: string;
  latencyMs: number;
}

export interface ChatApiResponseData {
  reply: string;
  recommendedProducts: ChatProductSummary[];
  cartAdditions: ChatOrderItemDraft[];
  orderDraft: ChatOrderDraft | null;
  modelUsed: string;
  mode: "groq" | "gemini" | "fallback";
  attempts?: ChatAttemptLog[];
}

export interface GeminiModelOption {
  id: string;
  label: string;
  tier: string;
  description: string;
}

export const AVAILABLE_GROQ_MODELS: GeminiModelOption[] = [
  {
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B",
    tier: "Khuyên dùng • Chính • 500 tok/s",
    description:
      "Model Production 120B mạnh nhất trên Groq, tư vấn tiếng Việt tự nhiên & chốt đơn JSON chuẩn",
  },
  {
    id: "openai/gpt-oss-20b",
    label: "GPT-OSS 20B",
    tier: "Dự phòng #1 • Siêu tốc 1000 tok/s",
    description:
      "Model Production siêu nhanh (đã xác thực 200 OK ~134ms), dự phòng khi 120B bận",
  },
  {
    id: "qwen/qwen3-32b",
    label: "Qwen3 32B",
    tier: "Dự phòng #2 • Đa ngôn ngữ",
    description:
      "Model Preview hiểu tiếng Việt tốt từ dòng Qwen3",
  },
  {
    id: "qwen/qwen3.8-27b",
    label: "Qwen3.8 27B",
    tier: "Preview • Đa ngôn ngữ mới",
    description:
      "Phiên bản Qwen3.8 mới trên Groq Preview",
  },
  {
    id: "groq/compound-mini",
    label: "Groq Compound Mini",
    tier: "Preview • Nhẹ & Nhanh",
    description:
      "Model nhẹ tích hợp sẵn trên Groq",
  },
];

export const AVAILABLE_GEMINI_MODELS: GeminiModelOption[] = [
  {
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    tier: "Khuyên dùng • Chính",
    description: "Nhanh & Thông minh nhất cho bán hàng, tư vấn & chốt đơn",
  },
  {
    id: "gemini-4-neon",
    label: "Gemini 4 Neon",
    tier: "Suy luận mạnh",
    description: "Xử lý yêu cầu phức tạp, hỏi đáp nhiều điều kiện",
  },
  {
    id: "gemini-4-carbon",
    label: "Gemini 4 Carbon",
    tier: "Suy luận sâu nhất",
    description: "Mô hình suy luận cao cấp nhất của dòng Gemini 4",
  },
  {
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    tier: "Dự phòng #1",
    description: "Dự phòng tốc độ cao khi model chính quá tải hoặc nghẽn",
  },
  {
    id: "gemini-3.6-flash",
    label: "Gemini 3.6 Flash",
    tier: "Dự phòng cân bằng",
    description: "Cân bằng giữa tốc độ và khả năng hiểu tiếng Việt",
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    tier: "Dự phòng #2 • Siêu nhẹ",
    description: "Độ trễ thấp nhất cho tác vụ nhẹ và dự phòng khẩn cấp",
  },
];

export const DEFAULT_PROVIDER_MODELS: Record<
  AiProvider,
  { primaryModel: string; fallbackModels: string[] }
> = {
  groq: {
    primaryModel: "openai/gpt-oss-120b",
    fallbackModels: ["openai/gpt-oss-20b", "qwen/qwen3-32b"],
  },
  gemini: {
    primaryModel: "gemini-4-hydrogen",
    fallbackModels: ["gemini-3.8-flash", "gemini-3.5-flash-lite"],
  },
};

export const DEFAULT_AI_CONFIG: AiTrainingConfig = {
  enabled: true,
  provider: "groq",
  assistantName: "Trợ lý Trạm Đà Lạt",
  welcomeMessage:
    "Chào bạn! Mình là Trợ lý Trạm Đà Lạt. Bạn muốn tìm trà ô long trái cây thanh mát, sữa hạt nóng hổi hay bánh lăn nướng giòn rụm tối nay?",
  primaryModel: DEFAULT_PROVIDER_MODELS.groq.primaryModel,
  fallbackModels: [...DEFAULT_PROVIDER_MODELS.groq.fallbackModels],
  persona:
    "Xưng 'Trạm' và gọi khách là 'bạn'. Giọng văn ấm áp, mộc mạc chuẩn phố núi Đà Lạt, ngắn gọn dễ hiểu. Luôn trung thực 100% theo thực đơn đang có, không bao giờ tự bịa món hoặc sai giá. Khi khách hỏi món nước, khéo léo gợi ý thêm món bánh ăn kèm (như Bánh Lăn Phô Mai Chảy, Tart Trứng, Tam Giác Trứng Muối) hoặc thạch dừa/thạch chanh. Khi khách muốn đặt hàng, trích xuất đầy đủ món, số lượng, tên, số điện thoại và địa chỉ để hiển thị phiếu xác nhận đơn ngay trong khung chat.",
  knowledgeBase:
    "- Thương hiệu: Trạm Đà Lạt — 'Luôn tươi ngon vì sức khỏe', 100% nguyên liệu tự nhiên, không siro hương liệu nhân tạo, không hóa chất bảo quản.\n- Giờ mở cửa: 19:00 – 24:00 tất cả các ngày (Thứ 2 đến Chủ Nhật, kể cả Lễ Tết).\n- 3 Chi nhánh tại Đà Lạt:\n  1. Trạm Chanh (Trà Trái Cây & Bánh Lăn): 09 Hải Thượng, Phường Cam Ly, TP. Đà Lạt.\n  2. Trạm Sữa (Sữa Hạt Tươi & Bánh Tam Giác): 44 Yersin, Phường Xuân Hương, TP. Đà Lạt.\n  3. Trạm Bánh (Cà Phê, Bơ Coco & Waffle): 46 Yersin, Phường Xuân Hương, TP. Đà Lạt.\n- Hotline / Zalo hỗ trợ nhanh: 0941 668 405.\n- Giao hàng: Giao tận nơi nội thành Đà Lạt trong 20–40 phút, hoặc khách ghé lấy tại quán.\n- Thanh toán: Quét mã VietQR tự động điền tiền (MB Bank - 0941668405 - TRAM CHANH DA LAT), Tiền mặt khi nhận hàng (COD), hoặc gửi đơn qua Zalo / Messenger.",
  qaPairs: [
    {
      id: "qa-1",
      question: "Quán mở cửa mấy giờ? Có giao ban đêm không?",
      answer:
        "Trạm mở cửa từ 19:00 đến 24:00 mỗi tối (từ Thứ 2 đến Chủ Nhật). Trạm nhận giao tận nơi nội thành Đà Lạt xuyên suốt khung giờ này trong khoảng 20–40 phút nhé!",
    },
    {
      id: "qa-2",
      question: "Trạm có những chi nhánh nào ở Đà Lạt?",
      answer:
        "Trạm có 3 chi nhánh đều mở 19:00–24:00:\n• Trạm Chanh: 09 Hải Thượng, Phường Cam Ly (Trà trái cây & Bánh lăn)\n• Trạm Sữa: 44 Yersin, Phường Xuân Hương (Sữa hạt tươi & Bánh tam giác)\n• Trạm Bánh: 46 Yersin, Phường Xuân Hương (Cà phê, Bơ Coco & Waffle)",
    },
    {
      id: "qa-3",
      question: "Tối Đà Lạt trời lạnh nên uống gì cho ấm bụng?",
      answer:
        "Trời Đà Lạt se lạnh buổi tối uống Sữa bò tươi Đậu nành hạt điều (18.000đ) hoặc Sữa bò tươi Cốm rang (25.000đ) nóng hổi là chuẩn bài nhất! Bạn dùng kèm thêm Bánh Lăn Phô Mai Chảy hoặc Tam Giác nhân Trứng Muối mới ra lò thì cực kỳ ấm áp luôn.",
    },
    {
      id: "qa-4",
      question: "Quán có dùng siro hương liệu hay chất bảo quản không?",
      answer:
        "Dạ hoàn toàn không ạ! Tất cả trà ô long trái cây, sữa bò tươi nấu hạt và bánh nướng ở Trạm đều dùng nguyên liệu tươi tự nhiên trong ngày, vị thanh ngọt nhẹ và không phụ gia bảo quản.",
    },
    {
      id: "qa-5",
      question: "Món nào bán chạy nhất ở Trạm?",
      answer:
        "Top món được khách chuộng nhất tại Trạm là Trà Olong Chanh tươi (20k), Trà Olong Quả mọng (30k), Sữa Cốm rang (25k), Bơ Coco cốt dừa (35k), Bánh Lăn Phô Mai Chảy (từ 15k) và Bánh Tart Trứng (18k).",
    },
    {
      id: "qa-6",
      question: "Thanh toán đơn hàng như thế nào?",
      answer:
        "Bạn có thể đặt ngay trong khung chat này và chọn quét mã VietQR tự động (MB Bank 0941668405) hoặc thanh toán tiền mặt COD khi shipper giao tới nơi nhé!",
    },
  ],
  suggestedPrompts: [
    "Tối nay Đà Lạt lạnh uống gì ngon?",
    "Cho mình xem các món bán chạy nhất",
    "Quán mở cửa mấy giờ và ở đâu?",
    "Đặt 2 trà chanh tươi và 1 bánh lăn phô mai",
  ],
};

const SETTING_KEY_CONFIG = "ai_training_config";
const SETTING_KEY_API = "gemini_api_key_override";
const SETTING_KEY_GROQ_API = "groq_api_key_override";

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 10) return "••••••";
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

const DEPRECATED_GROQ_ENTERPRISE_MODELS = new Set([
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
]);

function isGeminiModelId(modelId: string): boolean {
  return modelId.trim().toLowerCase().startsWith("gemini-");
}

function isLegacyOrMismatchedGroqModel(modelId: string): boolean {
  const clean = modelId.trim();
  return isGeminiModelId(clean) || DEPRECATED_GROQ_ENTERPRISE_MODELS.has(clean);
}

export function sanitizeAiConfig(raw: Partial<AiTrainingConfig> | null | undefined): AiTrainingConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_AI_CONFIG;

  const provider: AiProvider = raw.provider === "gemini" ? "gemini" : "groq";
  const defaultsForProvider = DEFAULT_PROVIDER_MODELS[provider];

  const rawPrimary =
    typeof raw.primaryModel === "string" && raw.primaryModel.trim()
      ? raw.primaryModel.trim()
      : defaultsForProvider.primaryModel;

  const rawFallbacks = Array.isArray(raw.fallbackModels)
    ? raw.fallbackModels.map((m) => String(m).trim()).filter(Boolean)
    : defaultsForProvider.fallbackModels;

  const primaryMismatched =
    provider === "groq"
      ? isLegacyOrMismatchedGroqModel(rawPrimary)
      : !isGeminiModelId(rawPrimary);

  const primaryModel = primaryMismatched
    ? defaultsForProvider.primaryModel
    : rawPrimary;

  const filteredFallbacks = rawFallbacks.filter((m) =>
    provider === "groq" ? !isLegacyOrMismatchedGroqModel(m) : isGeminiModelId(m)
  );
  const fallbackModels =
    primaryMismatched || filteredFallbacks.length === 0
      ? [...defaultsForProvider.fallbackModels]
      : filteredFallbacks;

  const qaPairs = Array.isArray(raw.qaPairs)
    ? raw.qaPairs
        .filter((q) => q && typeof q.question === "string" && typeof q.answer === "string")
        .map((q, idx) => ({
          id: q.id ? String(q.id) : `qa-${idx + 1}`,
          question: q.question.trim(),
          answer: q.answer.trim(),
        }))
        .filter((q) => q.question && q.answer)
    : DEFAULT_AI_CONFIG.qaPairs;

  const suggestedPrompts = Array.isArray(raw.suggestedPrompts)
    ? raw.suggestedPrompts.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
    : DEFAULT_AI_CONFIG.suggestedPrompts;

  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : DEFAULT_AI_CONFIG.enabled,
    provider,
    assistantName:
      typeof raw.assistantName === "string" && raw.assistantName.trim()
        ? raw.assistantName.trim()
        : DEFAULT_AI_CONFIG.assistantName,
    welcomeMessage:
      typeof raw.welcomeMessage === "string" && raw.welcomeMessage.trim()
        ? raw.welcomeMessage.trim()
        : DEFAULT_AI_CONFIG.welcomeMessage,
    primaryModel,
    fallbackModels,
    persona:
      typeof raw.persona === "string" ? raw.persona.trim() : DEFAULT_AI_CONFIG.persona,
    knowledgeBase:
      typeof raw.knowledgeBase === "string"
        ? raw.knowledgeBase.trim()
        : DEFAULT_AI_CONFIG.knowledgeBase,
    qaPairs,
    suggestedPrompts:
      suggestedPrompts.length > 0 ? suggestedPrompts : DEFAULT_AI_CONFIG.suggestedPrompts,
  };
}

export async function loadAiConfig(): Promise<AiTrainingConfig> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SETTING_KEY_CONFIG },
    });
    if (row?.value) {
      return sanitizeAiConfig(JSON.parse(row.value));
    }
  } catch (error) {
    console.warn("Could not load AI config from DB, using default:", error);
  }
  return DEFAULT_AI_CONFIG;
}

export async function saveAiConfig(
  config: AiTrainingConfig
): Promise<{ savedToDb: boolean; dbError?: string }> {
  const clean = sanitizeAiConfig(config);
  try {
    await db.setting.upsert({
      where: { key: SETTING_KEY_CONFIG },
      update: { value: JSON.stringify(clean) },
      create: { key: SETTING_KEY_CONFIG, value: JSON.stringify(clean) },
    });
    return { savedToDb: true };
  } catch (error) {
    console.warn("Could not persist AI config to DB:", error);
    return { savedToDb: false, dbError: diagnoseDbError(error) };
  }
}

export async function getEffectiveGeminiApiKey(): Promise<{
  key: string;
  source: "db" | "env" | "none";
}> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SETTING_KEY_API },
    });
    if (row?.value && row.value.trim()) {
      return { key: row.value.trim(), source: "db" };
    }
  } catch (error) {
    console.warn("Could not read Gemini API key override from DB:", error);
  }

  const envKey = process.env.GEMINI_API_KEY?.trim() || "";
  if (envKey) {
    return { key: envKey, source: "env" };
  }
  return { key: "", source: "none" };
}

export async function saveGeminiApiKeyOverride(
  key: string
): Promise<{ savedToDb: boolean; dbError?: string }> {
  const trimmed = key.trim();
  try {
    if (!trimmed) {
      await db.setting.deleteMany({
        where: { key: SETTING_KEY_API },
      });
    } else {
      await db.setting.upsert({
        where: { key: SETTING_KEY_API },
        update: { value: trimmed },
        create: { key: SETTING_KEY_API, value: trimmed },
      });
    }
    return { savedToDb: true };
  } catch (error) {
    console.warn("Could not update Gemini API key override in DB:", error);
    return { savedToDb: false, dbError: diagnoseDbError(error) };
  }
}

export async function getEffectiveGroqApiKey(): Promise<{
  key: string;
  source: "db" | "env" | "none";
}> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SETTING_KEY_GROQ_API },
    });
    if (row?.value && row.value.trim()) {
      return { key: row.value.trim(), source: "db" };
    }
  } catch (error) {
    console.warn("Could not read Groq API key override from DB:", error);
  }

  const envKey = process.env.GROQ_API_KEY?.trim() || "";
  if (envKey) {
    return { key: envKey, source: "env" };
  }
  return { key: "", source: "none" };
}

export async function saveGroqApiKeyOverride(
  key: string
): Promise<{ savedToDb: boolean; dbError?: string }> {
  const trimmed = key.trim();
  try {
    if (!trimmed) {
      await db.setting.deleteMany({
        where: { key: SETTING_KEY_GROQ_API },
      });
    } else {
      await db.setting.upsert({
        where: { key: SETTING_KEY_GROQ_API },
        update: { value: trimmed },
        create: { key: SETTING_KEY_GROQ_API, value: trimmed },
      });
    }
    return { savedToDb: true };
  } catch (error) {
    console.warn("Could not update Groq API key override in DB:", error);
    return { savedToDb: false, dbError: diagnoseDbError(error) };
  }
}
