import { NextRequest, NextResponse } from "next/server";
import {
  getEffectiveGeminiApiKey,
  getEffectiveGroqApiKey,
  loadAiConfig,
  sanitizeAiConfig,
  type AiTrainingConfig,
  type ChatHistoryMessage,
} from "@/lib/aiConfig";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { runChatCompletion } from "@/lib/geminiChat";

export const dynamic = "force-dynamic";

const RATE_LIMIT_MAX_REQUESTS = 30;
const RATE_LIMIT_WINDOW_MS = 60_000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const ipRateLimits = new Map<string, RateLimitBucket>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();

  // Prune expired buckets to keep map bounded
  ipRateLimits.forEach((bucket, key) => {
    if (now >= bucket.resetAt) {
      ipRateLimits.delete(key);
    }
  });

  const current = ipRateLimits.get(ip);
  if (!current || now >= current.resetAt) {
    ipRateLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  current.count += 1;
  return true;
}

export async function GET() {
  try {
    const config = await loadAiConfig();
    return NextResponse.json({
      success: true,
      data: {
        enabled: config.enabled,
        assistantName: config.assistantName,
        welcomeMessage: config.welcomeMessage,
        suggestedPrompts: config.suggestedPrompts,
      },
    });
  } catch (error) {
    console.error("GET /api/chat error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể tải cấu hình trợ lý AI." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      {
        success: false,
        error: "Bạn gửi tin nhắn hơi nhanh, vui lòng đợi một lát rồi thử lại nhé.",
      },
      { status: 429 }
    );
  }

  let body: {
    messages?: unknown;
    cartItems?: unknown;
    testConfig?: Partial<AiTrainingConfig>;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    return NextResponse.json(
      { success: false, error: "Vui lòng nhập nội dung tin nhắn." },
      { status: 400 }
    );
  }

  const cleanMessages: ChatHistoryMessage[] = body.messages
    .filter(
      (m): m is ChatHistoryMessage =>
        Boolean(m) &&
        typeof m === "object" &&
        ((m as ChatHistoryMessage).role === "user" ||
          (m as ChatHistoryMessage).role === "assistant") &&
        typeof (m as ChatHistoryMessage).content === "string" &&
        (m as ChatHistoryMessage).content.trim().length > 0
    )
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 2000),
    }));

  if (
    cleanMessages.length === 0 ||
    !cleanMessages.some((m) => m.role === "user")
  ) {
    return NextResponse.json(
      { success: false, error: "Danh sách tin nhắn không hợp lệ." },
      { status: 400 }
    );
  }

  const cleanCartItems = Array.isArray(body.cartItems)
    ? body.cartItems
        .filter(
          (
            item
          ): item is {
            id?: string;
            name: string;
            price: number;
            quantity: number;
            image?: string;
            subCategory?: string | null;
          } =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as { name?: unknown }).name === "string" &&
            Number.isFinite(Number((item as { price?: unknown }).price)) &&
            Number.isFinite(Number((item as { quantity?: unknown }).quantity))
        )
        .map((item) => ({
          id: typeof item.id === "string" ? item.id : undefined,
          name: item.name.trim(),
          price: Number(item.price),
          quantity: Math.max(1, Math.min(99, Math.round(Number(item.quantity)))),
          image: typeof item.image === "string" ? item.image : undefined,
          subCategory:
            typeof item.subCategory === "string" ? item.subCategory : null,
        }))
    : undefined;

  try {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifyAdminToken(token);

    const baseConfig = await loadAiConfig();
    const isAdminTest = Boolean(
      session.valid && body.testConfig && typeof body.testConfig === "object"
    );

    const effectiveConfig = isAdminTest
      ? sanitizeAiConfig({ ...baseConfig, ...body.testConfig })
      : baseConfig;

    if (!effectiveConfig.enabled && !isAdminTest) {
      return NextResponse.json(
        { success: false, error: "Trợ lý AI hiện đang tạm tắt." },
        { status: 503 }
      );
    }

    const [groqKeyInfo, geminiKeyInfo] = await Promise.all([
      getEffectiveGroqApiKey(),
      getEffectiveGeminiApiKey(),
    ]);
    const result = await runChatCompletion({
      messages: cleanMessages,
      cartItems: cleanCartItems,
      config: effectiveConfig,
      groqApiKey: groqKeyInfo.key,
      geminiApiKey: geminiKeyInfo.key,
    });

    if (!session.valid) {
      const { attempts: _attempts, ...publicData } = result;
      return NextResponse.json({ success: true, data: publicData });
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("POST /api/chat error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể xử lý hội thoại ngay lúc này." },
      { status: 500 }
    );
  }
}
