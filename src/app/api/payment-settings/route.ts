import { NextResponse } from "next/server";
import { loadPaymentSettings } from "@/lib/paymentConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await loadPaymentSettings();
    return NextResponse.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    console.error("GET /api/payment-settings error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể tải phương thức thanh toán." },
      { status: 500 }
    );
  }
}
