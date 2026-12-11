import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import {
  ensureDefaultProductsSeededIfEmpty,
  loadProductsWithAvailability,
} from "@/lib/productAvailability";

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
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const subCategory = searchParams.get("subCategory");
  const search = searchParams.get("q")?.toLowerCase() || null;
  const featured = searchParams.get("featured");
  const includeUnavailable = searchParams.get("includeUnavailable") === "true";

  const { products, categories } = await loadProductsWithAvailability({
    onlyAvailable: !includeUnavailable,
    onlyFeatured: featured === "true",
    category,
    subCategory,
    search,
  });

  return NextResponse.json({
    success: true,
    data: products,
    categories,
  });
}

export async function POST(request: NextRequest) {
  const unauthorized = await requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const {
      name,
      categoryName,
      subCategory,
      price,
      image,
      description,
      multiPrice,
      isFeatured,
      isAvailable,
    } = body;

    if (!name || !categoryName || price === undefined || price === null) {
      return NextResponse.json(
        { success: false, error: "Vui lòng nhập đầy đủ Tên, Danh mục và Giá" },
        { status: 400 }
      );
    }

    await ensureDefaultProductsSeededIfEmpty();

    const product = await db.product.create({
      data: {
        name: String(name).trim(),
        categoryName: String(categoryName).trim(),
        subCategory: subCategory ? String(subCategory).trim() : null,
        price: Number(price),
        image: image || "/images/products/trachanh.png",
        description: description ? String(description).trim() : null,
        multiPrice: multiPrice ? String(multiPrice).trim() : null,
        isFeatured: Boolean(isFeatured),
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      },
    });

    try {
      revalidatePath("/");
      revalidatePath("/menu");
      revalidatePath("/admin/products");
    } catch {
      // ignore revalidate errors
    }

    return NextResponse.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { success: false, error: "Không thể tạo sản phẩm mới trong cơ sở dữ liệu" },
      { status: 500 }
    );
  }
}
