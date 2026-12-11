import { execSync } from "node:child_process";

const resolvedUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  process.env.NEON_DATABASE_URL ||
  "";

const hasPostgresUrl = /^postgres(ql)?:\/\//i.test(resolvedUrl);
const isVercel = Boolean(process.env.VERCEL);
const isPostgres = hasPostgresUrl || isVercel;

if (isPostgres) {
  console.log(
    "[prisma-build] Generating PostgreSQL Prisma Client (prisma/schema.postgres.prisma)..."
  );
  execSync("npx prisma generate --schema=prisma/schema.postgres.prisma", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL:
        hasPostgresUrl
          ? resolvedUrl
          : "postgresql://user:pass@localhost:5432/webtram",
    },
  });

  if (hasPostgresUrl) {
    console.log(
      "[prisma-build] Syncing schema to PostgreSQL via prisma db push..."
    );
    try {
      execSync(
        "npx prisma db push --schema=prisma/schema.postgres.prisma --skip-generate",
        {
          stdio: "inherit",
          env: {
            ...process.env,
            DATABASE_URL: resolvedUrl,
          },
        }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(
        `[prisma-build] Warning: prisma db push failed during build (continuing build): ${msg}`
      );
    }
  } else {
    console.warn(
      "[prisma-build] Warning: VERCEL detected without a postgres DATABASE_URL; skipped prisma db push."
    );
  }
} else {
  console.log(
    "[prisma-build] Generating SQLite Prisma Client (prisma/schema.prisma)..."
  );
  execSync("npx prisma generate --schema=prisma/schema.prisma", {
    stdio: "inherit",
    env: process.env,
  });
}
