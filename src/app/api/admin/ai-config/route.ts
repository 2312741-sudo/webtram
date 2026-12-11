import { NextRequest, NextResponse } from "next/server";
import {
  AVAILABLE_GEMINI_MODELS,
  AVAILABLE_GROQ_MODELS,
  DEFAULT_PROVIDER_MODELS,
  getEffectiveGeminiApiKey,
  getEffectiveGroqApiKey,
  loadAiConfig,
  maskApiKey,
  sanitizeAiConfig,
  saveAiConfig,
  saveGeminiApiKeyOverride,
  saveGroqApiKeyOverride,
  type AiProvider,
  type AiTrainingConfig,
} from "@/lib/aiConfig";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { testGeminiModels, testGroqModels } from "@/lib/geminiChat";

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
    const [config, groqKeyInfo, geminiKeyInfo] = await Promise.all([
      loadAiConfig(),
      getEffectiveGroqApiKey(),
      getEffectiveGeminiApiKey(),
    ]);

    const activeKeyInfo = config.provider === "gemini" ? geminiKeyInfo : groqKeyInfo;

    return NextResponse.json({
      success: true,
      data: {
        config,
        groqKeySource: groqKeyInfo.source,
        groqMaskedKey: maskApiKey(groqKeyInfo.key),
        hasGroqKey: Boolean(groqKeyInfo.key),
        geminiKeySource: geminiKeyInfo.source,
        geminiMaskedKey: maskApiKey(geminiKeyInfo.key),
        hasGeminiKey: Boolean(geminiKeyInfo.key),
        keySource: activeKeyInfo.source,
        maskedKey: maskApiKey(activeKeyInfo.key),
        hasKey: Boolean(activeKeyInfo.key),
        availableGroqModels: AVAILABLE_GROQ_MODELS,
        availableGeminiModels: AVAILABLE_GEMINI_MODELS,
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
    groqApiKeyOverride?: unknown;
    clearGroqApiKeyOverride?: unknown;
    geminiApiKeyOverride?: unknown;
    clearGeminiApiKeyOverride?: unknown;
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

    // Handle explicit Groq / Gemini overrides
    if (body.clearGroqApiKeyOverride === true) {
      const res = await saveGroqApiKeyOverride("");
      keySaved = keySaved && res.savedToDb;
    } else if (
      typeof body.groqApiKeyOverride === "string" &&
      body.groqApiKeyOverride.trim()
    ) {
      const res = await saveGroqApiKeyOverride(body.groqApiKeyOverride.trim());
      keySaved = keySaved && res.savedToDb;
    }

    if (body.clearGeminiApiKeyOverride === true) {
      const res = await saveGeminiApiKeyOverride("");
      keySaved = keySaved && res.savedToDb;
    } else if (
      typeof body.geminiApiKeyOverride === "string" &&
      body.geminiApiKeyOverride.trim()
    ) {
      const res = await saveGeminiApiKeyOverride(body.geminiApiKeyOverride.trim());
      keySaved = keySaved && res.savedToDb;
    }

    // Backward-compatible generic apiKeyOverride / clearApiKeyOverride
    if (body.clearApiKeyOverride === true) {
      const res =
        cleanConfig.provider === "groq"
          ? await saveGroqApiKeyOverride("")
          : await saveGeminiApiKeyOverride("");
      keySaved = keySaved && res.savedToDb;
    } else if (
      typeof body.apiKeyOverride === "string" &&
      body.apiKeyOverride.trim()
    ) {
      const trimmedGenericKey = body.apiKeyOverride.trim();
      const targetProvider: AiProvider =
        trimmedGenericKey.startsWith("gsk_") || cleanConfig.provider === "groq"
          ? "groq"
          : "gemini";
      const res =
        targetProvider === "groq"
          ? await saveGroqApiKeyOverride(trimmedGenericKey)
          : await saveGeminiApiKeyOverride(trimmedGenericKey);
      keySaved = keySaved && res.savedToDb;
    }

    const [groqKeyInfo, geminiKeyInfo, latestConfig] = await Promise.all([
      getEffectiveGroqApiKey(),
      getEffectiveGeminiApiKey(),
      configSaved ? loadAiConfig() : Promise.resolve(cleanConfig),
    ]);

    const activeKeyInfo =
      latestConfig.provider === "gemini" ? geminiKeyInfo : groqKeyInfo;

    return NextResponse.json({
      success: true,
      data: {
        config: latestConfig,
        groqKeySource: groqKeyInfo.source,
        groqMaskedKey: maskApiKey(groqKeyInfo.key),
        hasGroqKey: Boolean(groqKeyInfo.key),
        geminiKeySource: geminiKeyInfo.source,
        geminiMaskedKey: maskApiKey(geminiKeyInfo.key),
        hasGeminiKey: Boolean(geminiKeyInfo.key),
        keySource: activeKeyInfo.source,
        maskedKey: maskApiKey(activeKeyInfo.key),
        hasKey: Boolean(activeKeyInfo.key),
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
    provider?: unknown;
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
    const savedConfig = await loadAiConfig();
    const provider: AiProvider =
      body?.provider === "gemini"
        ? "gemini"
        : body?.provider === "groq"
          ? "groq"
          : savedConfig.provider;

    const customKey =
      typeof body?.testApiKey === "string" ? body.testApiKey.trim() : "";

    let apiKey = customKey;
    let keyUsedSource: "custom" | "db" | "env" | "none" = "custom";

    if (!apiKey) {
      const effective =
        provider === "groq"
          ? await getEffectiveGroqApiKey()
          : await getEffectiveGeminiApiKey();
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
      if (savedConfig.provider === provider) {
        targetModels = Array.from(
          new Set(
            [savedConfig.primaryModel, ...savedConfig.fallbackModels].filter(Boolean)
          )
        );
      } else {
        const defaults = DEFAULT_PROVIDER_MODELS[provider];
        targetModels = [defaults.primaryModel, ...defaults.fallbackModels];
      }
    }

    if (targetModels.length === 0) {
      targetModels =
        provider === "groq"
          ? AVAILABLE_GROQ_MODELS.map((m) => m.id)
          : AVAILABLE_GEMINI_MODELS.map((m) => m.id);
    }

    const results =
      provider === "groq"
        ? await testGroqModels(targetModels, apiKey)
        : await testGeminiModels(targetModels, apiKey);

    return NextResponse.json({
      success: true,
      data: {
        provider,
        results,
        keyUsedSource,
      },
    });
  } catch (error) {
    console.error("POST /api/admin/ai-config error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể kiểm tra danh sách model AI." },
      { status: 500 }
    );
  }
}
