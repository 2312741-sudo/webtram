import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { checkDatabaseHealth } from "@/lib/db";
import {
  detectTelegramChats,
  getEffectiveTelegramBotToken,
  loadTelegramConfig,
  maskTelegramToken,
  parseChatIds,
  sanitizeTelegramConfig,
  saveTelegramBotToken,
  saveTelegramConfig,
  sendTelegramTestMessage,
  type TelegramNotificationConfig,
} from "@/lib/telegramNotifier";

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
    const [config, tokenInfo, dbHealth] = await Promise.all([
      loadTelegramConfig(),
      getEffectiveTelegramBotToken(),
      checkDatabaseHealth(),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        config,
        hasToken: Boolean(tokenInfo.token),
        maskedToken: maskTelegramToken(tokenInfo.token),
        tokenSource: tokenInfo.source,
        dbHealth,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/notifications error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể tải cấu hình thông báo Telegram." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  let body: {
    config?: Partial<TelegramNotificationConfig>;
    botToken?: unknown;
    clearBotToken?: unknown;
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
      { success: false, error: "Thiếu dữ liệu cấu hình Telegram." },
      { status: 400 }
    );
  }

  const cleanConfig = sanitizeTelegramConfig(body.config);

  if (cleanConfig.enabled && parseChatIds(cleanConfig.chatIds).length === 0) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Vui lòng nhập hoặc bấm 'Tự động tìm nhóm Chat ID' trước khi bật báo đơn Telegram.",
      },
      { status: 400 }
    );
  }

  try {
    const cfgRes = await saveTelegramConfig(cleanConfig);
    let tokenSaved = true;
    let firstDbError = cfgRes.dbError;

    if (body.clearBotToken === true) {
      const tokRes = await saveTelegramBotToken("");
      tokenSaved = tokRes.savedToDb;
      firstDbError = firstDbError || tokRes.dbError;
    } else if (typeof body.botToken === "string" && body.botToken.trim()) {
      const tokRes = await saveTelegramBotToken(body.botToken.trim());
      tokenSaved = tokRes.savedToDb;
      firstDbError = firstDbError || tokRes.dbError;
    }

    if (!cfgRes.savedToDb || !tokenSaved) {
      return NextResponse.json(
        {
          success: false,
          error:
            firstDbError ||
            "Không thể lưu cấu hình Telegram vào cơ sở dữ liệu.",
          data: { savedToDb: false },
        },
        { status: 500 }
      );
    }

    try {
      revalidatePath("/admin/notifications");
    } catch {
      // ignore revalidate errors
    }

    const [latestConfig, tokenInfo] = await Promise.all([
      loadTelegramConfig(),
      getEffectiveTelegramBotToken(),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        config: latestConfig,
        hasToken: Boolean(tokenInfo.token),
        maskedToken: maskTelegramToken(tokenInfo.token),
        tokenSource: tokenInfo.source,
        savedToDb: true,
      },
    });
  } catch (error) {
    console.error("PUT /api/admin/notifications error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể lưu cấu hình thông báo Telegram." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  let body: {
    action?: unknown;
    botToken?: unknown;
    chatIds?: unknown;
    siteUrl?: unknown;
    includeOrderLink?: unknown;
  } = {};

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  const customToken =
    typeof body.botToken === "string" ? body.botToken.trim() : "";
  const tokenInfo = customToken
    ? { token: customToken, source: "custom" as const }
    : await getEffectiveTelegramBotToken();

  if (body.action === "detect_chats") {
    const result = await detectTelegramChats(tokenInfo.token);
    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Không thể kết nối tới Telegram Bot.",
          data: result,
        },
        { status: 400 }
      );
    }
    return NextResponse.json({
      success: true,
      data: {
        botName: result.botName,
        botUsername: result.botUsername,
        chats: result.chats,
      },
    });
  }

  if (body.action === "test") {
    const savedConfig = await loadTelegramConfig();
    const targetChatIds =
      typeof body.chatIds === "string" ? body.chatIds : savedConfig.chatIds;
    const siteUrl =
      typeof body.siteUrl === "string" && body.siteUrl.trim()
        ? body.siteUrl.trim()
        : savedConfig.siteUrl;
    const includeOrderLink =
      typeof body.includeOrderLink === "boolean"
        ? body.includeOrderLink
        : savedConfig.includeOrderLink;

    const testResult = await sendTelegramTestMessage({
      botToken: tokenInfo.token,
      chatIds: targetChatIds,
      siteUrl,
      includeOrderLink,
    });

    if (!testResult.ok) {
      return NextResponse.json(
        {
          success: false,
          error: testResult.error || "Không gửi được tin nhắn thử qua Telegram.",
          data: testResult,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: testResult,
    });
  }

  return NextResponse.json(
    { success: false, error: "Hành động kiểm tra không hợp lệ." },
    { status: 400 }
  );
}
