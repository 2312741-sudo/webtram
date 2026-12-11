import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import {
  VIETNAM_BANKS,
  loadPaymentSettings,
  sanitizePaymentSettings,
  savePaymentSettings,
  type PaymentSettings,
} from "@/lib/paymentConfig";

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
    const settings = await loadPaymentSettings();
    return NextResponse.json({
      success: true,
      data: {
        settings,
        banks: VIETNAM_BANKS,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/payment-settings error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể tải thiết lập tài khoản thanh toán." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  let body: { settings?: Partial<PaymentSettings> } | Partial<PaymentSettings>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }

  const rawSettings =
    body && typeof body === "object" && "settings" in body && body.settings
      ? body.settings
      : (body as Partial<PaymentSettings>);

  if (!rawSettings || typeof rawSettings !== "object") {
    return NextResponse.json(
      { success: false, error: "Thiếu dữ liệu thiết lập thanh toán." },
      { status: 400 }
    );
  }

  const cleanSettings = sanitizePaymentSettings(rawSettings);

  if (cleanSettings.enableVietQR) {
    if (!/^[A-Za-z0-9]{4,30}$/.test(cleanSettings.accountNo)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Số tài khoản ngân hàng cần từ 4 đến 30 ký tự chữ/số và không chứa khoảng trắng.",
        },
        { status: 400 }
      );
    }
    if (!cleanSettings.accountName || cleanSettings.accountName.length < 2) {
      return NextResponse.json(
        {
          success: false,
          error: "Vui lòng nhập tên chủ tài khoản nhận tiền hợp lệ.",
        },
        { status: 400 }
      );
    }
  }

  try {
    const { savedToDb, dbError } = await savePaymentSettings(cleanSettings);
    if (!savedToDb) {
      return NextResponse.json(
        {
          success: false,
          error:
            dbError ||
            "Không thể ghi cấu hình thanh toán vào cơ sở dữ liệu. Vui lòng kiểm tra kết nối DB.",
        },
        { status: 500 }
      );
    }

    try {
      revalidatePath("/cart");
      revalidatePath("/order/[id]", "page");
      revalidatePath("/admin/payment");
    } catch {
      // Ignore revalidate errors in non-standard runtimes
    }

    const latest = await loadPaymentSettings();
    return NextResponse.json({
      success: true,
      data: {
        settings: latest,
        savedToDb: true,
      },
    });
  } catch (error) {
    console.error("PUT /api/admin/payment-settings error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể lưu thiết lập thanh toán." },
      { status: 500 }
    );
  }
}
