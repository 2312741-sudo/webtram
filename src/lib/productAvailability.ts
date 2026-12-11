import { db } from "@/lib/db";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  type CategoryItem,
  type ProductItem,
} from "@/lib/defaultData";

export interface LoadProductsOptions {
  onlyAvailable?: boolean;
  onlyFeatured?: boolean;
  category?: string | null;
  subCategory?: string | null;
  search?: string | null;
  take?: number;
  adminOrder?: boolean;
}

export interface LoadedProductsResult {
  products: ProductItem[];
  categories: CategoryItem[];
  fromDb: boolean;
}

/**
 * Seed DEFAULT_CATEGORIES & DEFAULT_PRODUCTS using Prisma upsert loops when db.product is empty.
 * Avoids `createMany({ skipDuplicates })` so it works identically on SQLite and PostgreSQL.
 */
export async function ensureDefaultProductsSeededIfEmpty(): Promise<void> {
  const existingCount = await db.product.count();
  if (existingCount > 0) return;

  for (const cat of DEFAULT_CATEGORIES) {
    await db.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, order: cat.order },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        order: cat.order,
      },
    });
  }

  for (const p of DEFAULT_PRODUCTS) {
    await db.product.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        name: p.name,
        categoryName: p.categoryName,
        subCategory: p.subCategory || null,
        price: p.price,
        multiPrice: p.multiPrice || null,
        image: p.image,
        description: p.description || null,
        unit: p.unit || "Ly/Phần",
        isAvailable: p.isAvailable ?? true,
        isFeatured: p.isFeatured ?? false,
        categoryId: null,
      },
    });
  }
}

/**
 * Ensures a default product ID exists in DB before PATCH/DELETE if DB had not been seeded yet.
 */
export async function ensureProductExistsForMutation(id: string): Promise<boolean> {
  const existing = await db.product.findUnique({ where: { id } });
  if (existing) return true;

  await ensureDefaultProductsSeededIfEmpty();
  const afterSeed = await db.product.findUnique({ where: { id } });
  if (afterSeed) return true;

  const fallback = DEFAULT_PRODUCTS.find((p) => p.id === id);
  if (!fallback) return false;

  await db.product.upsert({
    where: { id: fallback.id },
    update: {},
    create: {
      id: fallback.id,
      name: fallback.name,
      categoryName: fallback.categoryName,
      subCategory: fallback.subCategory || null,
      price: fallback.price,
      multiPrice: fallback.multiPrice || null,
      image: fallback.image,
      description: fallback.description || null,
      unit: fallback.unit || "Ly/Phần",
      isAvailable: fallback.isAvailable ?? true,
      isFeatured: fallback.isFeatured ?? false,
      categoryId: null,
    },
  });
  return true;
}

/**
 * Load products respecting `totalCount > 0` so toggling all/some products off in DB
 * is never overridden by DEFAULT_PRODUCTS fallback.
 */
export async function loadProductsWithAvailability(
  options: LoadProductsOptions = {}
): Promise<LoadedProductsResult> {
  const {
    onlyAvailable = false,
    onlyFeatured = false,
    category = null,
    subCategory = null,
    search = null,
    take,
    adminOrder = false,
  } = options;

  try {
    const totalCount = await db.product.count();

    if (totalCount > 0) {
      const where: Record<string, any> = {};
      if (onlyAvailable) {
        where.isAvailable = true;
      }
      if (onlyFeatured) {
        where.isFeatured = true;
      }
      if (category && category !== "all") {
        where.categoryName = { contains: category };
      }
      if (subCategory) {
        where.subCategory = subCategory;
      }
      if (search) {
        where.OR = [
          { name: { contains: search } },
          { subCategory: { contains: search } },
        ];
      }

      const [dbProducts, dbCategories] = await Promise.all([
        db.product.findMany({
          where,
          orderBy: adminOrder
            ? [{ categoryName: "asc" }, { createdAt: "desc" }]
            : [{ isFeatured: "desc" }, { createdAt: "desc" }],
          ...(take ? { take } : {}),
        }),
        db.category.findMany({
          orderBy: { order: "asc" },
        }),
      ]);

      return {
        products: dbProducts.map((p) => ({
          id: p.id,
          name: p.name,
          categoryName: p.categoryName,
          subCategory: p.subCategory || "",
          price: p.price,
          multiPrice: p.multiPrice ?? null,
          image: p.image,
          description: p.description || "",
          unit: p.unit || "Ly/Phần",
          isAvailable: Boolean(p.isAvailable),
          isFeatured: Boolean(p.isFeatured),
          categoryId: p.categoryId ?? null,
          createdAt: p.createdAt?.toISOString(),
          updatedAt: p.updatedAt?.toISOString(),
        })),
        categories:
          dbCategories && dbCategories.length > 0
            ? dbCategories.map((c) => ({
                id: c.id,
                name: c.name,
                slug: c.slug,
                order: c.order,
              }))
            : DEFAULT_CATEGORIES,
        fromDb: true,
      };
    }
  } catch (error) {
    console.warn("Database product query failed, using DEFAULT_PRODUCTS fallback:", error);
  }

  let filtered = [...DEFAULT_PRODUCTS];
  if (onlyAvailable) {
    filtered = filtered.filter((p) => p.isAvailable !== false);
  }
  if (onlyFeatured) {
    filtered = filtered.filter((p) => p.isFeatured);
  }
  if (category && category !== "all") {
    filtered = filtered.filter((p) => p.categoryName.includes(category));
  }
  if (subCategory) {
    filtered = filtered.filter((p) => p.subCategory === subCategory);
  }
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q)
    );
  }
  if (take) {
    filtered = filtered.slice(0, take);
  }

  return {
    products: filtered,
    categories: DEFAULT_CATEGORIES,
    fromDb: false,
  };
}
