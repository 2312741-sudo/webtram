"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  LockKey,
  User,
  Eye,
  EyeSlash,
  ArrowRight,
  ShieldCheck,
  WarningCircle,
  ArrowLeft,
} from "@phosphor-icons/react/dist/ssr";
import TramRibbon from "@/components/TramRibbon";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/admin";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Vui lòng nhập tài khoản và mật khẩu");
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Tài khoản hoặc mật khẩu không chính xác");
      }

      window.location.href = callbackUrl;
    } catch (err: any) {
      setError(err.message || "Đăng nhập thất bại");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-paper-card rounded-3xl border-2 border-ink shadow-tram overflow-hidden">
      <TramRibbon height="h-1.5" />

      <div className="p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <div className="relative inline-block">
            <img
              src="/logo-sm.webp"
              alt="Logo Trạm"
              width={64}
              height={64}
              decoding="async"
              className="w-16 h-16 rounded-2xl border-2 border-ink mx-auto object-cover shadow-xs"
            />
            <span className="absolute -bottom-1 -right-1 bg-[#EC9D38] p-1 rounded-full border border-ink">
              <ShieldCheck weight="duotone" className="w-4 h-4 text-ink" />
            </span>
          </div>

          <h1 className="font-serif text-2xl font-semibold text-ink uppercase tracking-wide">
            Trạm Quản Trị CMS
          </h1>
          <p className="text-xs text-muted font-medium">
            Đăng nhập để quản lý thực đơn, xem doanh thu và xử lý đơn hàng
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-[#FAECEC] border border-[#A1373B]/40 text-[#7E2930] text-xs font-bold flex items-center gap-2">
            <WarningCircle weight="duotone" className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-ink mb-1.5">
              Tên tài khoản
            </label>
            <div className="relative">
              <input
                type="text"
                name="admin_username"
                autoComplete="off"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên tài khoản"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-paper border-2 border-ink/25 focus:border-ink focus:bg-white text-sm font-bold text-ink outline-none transition-colors"
              />
              <User weight="duotone" className="w-4 h-4 text-ink/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-ink mb-1.5">
              Mật khẩu bảo mật
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="admin_password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-paper border-2 border-ink/25 focus:border-ink focus:bg-white text-sm font-bold text-ink outline-none transition-colors"
              />
              <LockKey weight="duotone" className="w-4 h-4 text-ink/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink/60 hover:text-ink p-1"
              >
                {showPassword ? (
                  <EyeSlash weight="duotone" className="w-4 h-4" />
                ) : (
                  <Eye weight="duotone" className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="btn-tactile w-full py-4 bg-[#A1373B] hover:bg-[#7E2930] text-white font-bold text-xs uppercase tracking-wider rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <span>Đang xác thực...</span>
              ) : (
                <>
                  <span>Đăng Nhập Vào Hệ Thống</span>
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-paper flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md mb-4 flex justify-between items-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:text-[#A1373B] transition-colors"
        >
          <ArrowLeft weight="bold" className="w-4 h-4" />
          <span>Về trang chủ Trạm</span>
        </Link>
        <span className="text-xs text-muted font-bold">Hệ Thống Trạm Đà Lạt</span>
      </div>

      <Suspense
        fallback={
          <div className="w-full max-w-md bg-paper-card rounded-3xl p-10 text-center font-bold text-ink">
            Đang tải trang đăng nhập...
          </div>
        }
      >
        <LoginForm />
      </Suspense>

      <div className="text-center text-xs text-muted font-semibold mt-6">
        © {new Date().getFullYear()} Trạm — Luôn tươi ngon vì sức khỏe
      </div>
    </div>
  );
}
