import { PrismaClient } from "@prisma/client";

const resolvedDatabaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  process.env.NEON_DATABASE_URL ||
  "";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedDatabaseUrl
      ? { datasources: { db: { url: resolvedDatabaseUrl } } }
      : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

export function diagnoseDbError(error: unknown): string {
  const raw =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === "string"
        ? error
        : "";
  const lower = raw.toLowerCase();

  if (
    process.env.VERCEL &&
    !/^postgres(ql)?:\/\//i.test(resolvedDatabaseUrl)
  ) {
    return "Vercel chưa có biến DATABASE_URL (PostgreSQL / Neon). Hãy vào Vercel → Settings → Environment Variables thêm DATABASE_URL rồi bấm Redeploy.";
  }

  if (
    lower.includes("protocol") && lower.includes("file:") ||
    lower.includes("sqlite_readonly") ||
    lower.includes("erofs")
  ) {
    return "Prisma đang chạy sai chế độ SQLite trên môi trường production. Vui lòng kiểm tra DATABASE_URL (postgresql://...) và Redeploy.";
  }

  if (
    lower.includes("does not exist") ||
    lower.includes("p2021") ||
    lower.includes("relation") && lower.includes("not exist")
  ) {
    return "Bảng dữ liệu chưa được khởi tạo trên PostgreSQL. Hãy Redeploy trên Vercel để tự động chạy prisma db push.";
  }

  if (
    lower.includes("can't reach database server") ||
    lower.includes("p1001") ||
    lower.includes("authentication failed") ||
    lower.includes("password authentication") ||
    lower.includes("enotfound") ||
    lower.includes("econnrefused")
  ) {
    return "Không kết nối được tới máy chủ PostgreSQL (Neon). Hãy kiểm tra lại chuỗi DATABASE_URL (có ?sslmode=require) và mật khẩu trên Vercel.";
  }

  return "Không thể ghi dữ liệu vào cơ sở dữ liệu. Vui lòng kiểm tra cấu hình DATABASE_URL trên Vercel.";
}

export async function checkDatabaseHealth(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (
    process.env.VERCEL &&
    !/^postgres(ql)?:\/\//i.test(resolvedDatabaseUrl)
  ) {
    return {
      ok: false,
      error:
        "Vercel chưa có biến DATABASE_URL (PostgreSQL / Neon). Hãy vào Vercel → Settings → Environment Variables thêm DATABASE_URL rồi bấm Redeploy.",
    };
  }

  try {
    await db.setting.count();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: diagnoseDbError(error),
    };
  }
}
