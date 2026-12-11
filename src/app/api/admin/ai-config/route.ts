import { NextRequest, NextResponse } from "next/server";
import {
  AVAILABLE_GEMINI_MODELS,
  getEffectiveGeminiApiKey,
  loadAiConfig,
  maskApiKey,
  sanitizeAiConfig,
  saveAiConfig,
  saveGeminiApiKeyOverride,
  type AiTrainingConfig,
} from "@/lib/aiConfig";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { testGeminiModels } from "@/lib/geminiChat";

export const dynamic = "force-dynamic";

async function requireAdminAuth(request: NextRequest): Promise<NextResponse | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifyAdminToken(token);
  if (!session.valid) {
    return NextResponse.json(
      { success: false, error: "Chưa đăng nhập hoặc phiên quản trị đã hết hạn." },
      { status: 401 }
    );
  }
  return null;
}

export async function GET(request: NextRequest) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const [config, { key, source: keySource }] = await Promise.all([
      loadAiConfig(),
      getEffectiveGeminiApiKey(),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        config,
        keySource,
        maskedKey: maskApiKey(key),
        hasKey: Boolean(key),
        availableModels: AVAILABLE_GEMINI_MODELS,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/ai-config error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể tải cấu hình AI." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  let body: {
    config?: Partial<AiTrainingConfig>;
    apiKeyOverride?: unknown;
    clearApiKeyOverride?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }

  if (!body?.config || typeof body.config !== "object") {
    return NextResponse.json(
      { success: false, error: "Thiếu dữ liệu cấu hình AI." },
      { status: 400 }
    );
  }

  try {
    const cleanConfig = sanitizeAiConfig(body.config);
    const { savedToDb: configSaved } = await saveAiConfig(cleanConfig);

    let keySaved = true;
    if (body.clearApiKeyOverride === true) {
      const res = await saveGeminiApiKeyOverride("");
      keySaved = res.savedToDb;
    } else if (typeof body.apiKeyOverride === "string" && body.apiKeyOverride.trim()) {
      const res = await saveGeminiApiKeyOverride(body.apiKeyOverride.trim());
      keySaved = res.savedToDb;
    }

    const [{ key, source: keySource }, latestConfig] = await Promise.all([
      getEffectiveGeminiApiKey(),
      configSaved ? loadAiConfig() : Promise.resolve(cleanConfig),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        config: latestConfig,
        keySource,
        maskedKey: maskApiKey(key),
        hasKey: Boolean(key),
        savedToDb: configSaved && keySaved,
      },
    });
  } catch (error) {
    console.error("PUT /api/admin/ai-config error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể lưu cấu hình AI." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  let body: {
    models?: unknown;
    testApiKey?: unknown;
  } = {};

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Dữ liệu kiểm tra model không hợp lệ." },
      { status: 400 }
    );
  }

  try {
    const customKey =
      typeof body?.testApiKey === "string" ? body.testApiKey.trim() : "";

    let apiKey = customKey;
    let keyUsedSource: "custom" | "db" | "env" | "none" = "custom";

    if (!apiKey) {
      const effective = await getEffectiveGeminiApiKey();
      apiKey = effective.key;
      keyUsedSource = effective.source;
    }

    let targetModels: string[] = [];
    if (Array.isArray(body?.models)) {
      targetModels = body.models
        .map((m) => (typeof m === "string" ? m.trim() : ""))
        .filter(Boolean);
    }

    if (targetModels.length === 0) {
      const config = await loadAiConfig();
      targetModels = Array.from(
        new Set([config.primaryModel, ...config.fallbackModels].filter(Boolean))
      );
    }

    if (targetModels.length === 0) {
      targetModels = AVAILABLE_GEMINI_MODELS.map((m) => m.id);
    }

    const results = await testGeminiModels(targetModels, apiKey);

    return NextResponse.json({
      success: true,
      data: {
        results,
        keyUsedSource,
      },
    });
  } catch (error) {
    console.error("POST /api/admin/ai-config error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể kiểm tra danh sách model Gemini." },
      { status: 500 }
    );
  }
}
