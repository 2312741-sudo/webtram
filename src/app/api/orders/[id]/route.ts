import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { loadPaymentSettings } from "@/lib/paymentConfig";
import { formatTransferContent, getVietQRUrl } from "@/lib/vietqr";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const idOrCode = params.id;
    const order = await db.order.findFirst({
      where: {
        OR: [{ id: idOrCode }, { orderCode: idOrCode }],
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Không tìm thấy đơn hàng" },
        { status: 404 }
      );
    }

    const paymentSettings = await loadPaymentSettings();
    const vietQrUrl = getVietQRUrl({
      amount: order.totalPrice,
      orderCode: order.orderCode,
      customerName: order.customerName,
      paymentSettings,
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          ...order,
          vietQrUrl,
          paymentInfo: {
            bankId: paymentSettings.bankId,
            bankName: paymentSettings.bankName,
            accountNo: paymentSettings.accountNo,
            accountName: paymentSettings.accountName,
            transferPrefix: paymentSettings.transferPrefix,
            transferContent: formatTransferContent(
              order.orderCode,
              paymentSettings.transferPrefix
            ),
            paymentNote: paymentSettings.paymentNote,
          },
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Lỗi hệ thống khi tìm đơn hàng" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifyAdminToken(token);
  if (!session.valid) {
    return NextResponse.json(
      { success: false, error: "Chưa đăng nhập hoặc phiên quản trị đã hết hạn." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { status, isPaid } = body;

    const updated = await db.order.update({
      where: { id: params.id },
      data: {
        ...(status && { status }),
        ...(isPaid !== undefined && { isPaid: Boolean(isPaid) }),
      },
      include: {
        items: true,
      },
    });

    try {
      revalidatePath("/admin/orders");
      revalidatePath(`/order/${updated.orderCode}`);
    } catch {
      // ignore revalidate errors
    }

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Không thể cập nhật đơn hàng" },
      { status: 500 }
    );
  }
}
