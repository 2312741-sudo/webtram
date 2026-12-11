import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { ensureProductExistsForMutation } from "@/lib/productAvailability";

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

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const product = await db.product.findUnique({
      where: { id: params.id },
    });

    if (!product) {
      return NextResponse.json(
        { success: false, error: "Không tìm thấy sản phẩm" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Lỗi hệ thống" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();

    const exists = await ensureProductExistsForMutation(params.id);
    if (!exists) {
      return NextResponse.json(
        { success: false, error: "Không tìm thấy sản phẩm để cập nhật" },
        { status: 404 }
      );
    }

    const product = await db.product.update({
      where: { id: params.id },
      data: {
        ...(body.name !== undefined && { name: String(body.name).trim() }),
        ...(body.price !== undefined && { price: Number(body.price) }),
        ...(body.categoryName !== undefined && {
          categoryName: String(body.categoryName).trim(),
        }),
        ...(body.subCategory !== undefined && { subCategory: body.subCategory }),
        ...(body.image !== undefined && { image: body.image }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.multiPrice !== undefined && { multiPrice: body.multiPrice }),
        ...(body.isAvailable !== undefined && {
          isAvailable: Boolean(body.isAvailable),
        }),
        ...(body.isFeatured !== undefined && {
          isFeatured: Boolean(body.isFeatured),
        }),
      },
    });

    try {
      revalidatePath("/");
      revalidatePath("/menu");
      revalidatePath("/admin/products");
    } catch {
      // ignore revalidate errors
    }

    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Không thể cập nhật trạng thái sản phẩm trong cơ sở dữ liệu",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const exists = await ensureProductExistsForMutation(params.id);
    if (!exists) {
      return NextResponse.json(
        { success: false, error: "Không tìm thấy sản phẩm để xóa" },
        { status: 404 }
      );
    }

    await db.product.delete({
      where: { id: params.id },
    });

    try {
      revalidatePath("/");
      revalidatePath("/menu");
      revalidatePath("/admin/products");
    } catch {
      // ignore revalidate errors
    }

    return NextResponse.json({ success: true, message: "Đã xóa sản phẩm" });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể xóa sản phẩm khỏi cơ sở dữ liệu" },
      { status: 500 }
    );
  }
}
