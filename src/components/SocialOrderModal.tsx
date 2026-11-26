"use client";

import React, { useState } from "react";
import { X, Copy, Check, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import {
  MESSENGER_DIRECT_URL,
  MESSENGER_SHORT_URL,
  FACEBOOK_PAGE_URL,
  ZALO_URL,
} from "@/lib/utils";
import BrandIcon from "./BrandIcon";
import TramRibbon from "./TramRibbon";

interface SocialOrderModalProps {
  isOpen: boolean;
  channel: "zalo" | "messenger";
  orderCode: string;
  messageContent: string;
  onClose: () => void;
}

export default function SocialOrderModal({
  isOpen,
  channel,
  orderCode,
  messageContent,
  onClose,
}: SocialOrderModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const isMessenger = channel === "messenger";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-ink/55 transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-paper-card rounded-3xl border-2 border-ink shadow-tram overflow-hidden z-10">
        {/* Header */}
        <div
          className={`p-5 flex items-center justify-between text-white ${
            isMessenger ? "bg-ink" : "bg-[#2C6779]"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
              <BrandIcon name={isMessenger ? "messenger" : "zalo"} className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg uppercase tracking-wide">
              {isMessenger ? "Gửi Đơn Qua Messenger" : "Gửi Đơn Qua Zalo"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
          >
            <X weight="bold" className="w-4 h-4" />
          </button>
        </div>
        <TramRibbon height="h-1" />

        {/* Steps Guide */}
        <div className="p-6 space-y-4">
          <div className="bg-[#FDF4E3] rounded-2xl p-4 border border-ink/20 text-xs font-semibold text-ink space-y-2.5">
            <div className="text-[#A1373B] font-bold uppercase tracking-wide">
              Đơn hàng #{orderCode} đã được khởi tạo thành công
            </div>
            <div className="space-y-1.5 text-ink/80">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-ink text-[#EC9D38] text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Bấm nút <strong>&ldquo;Copy nội dung&rdquo;</strong> bên dưới.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#2C6779] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Bấm mở {isMessenger ? "Messenger" : "Zalo"} và dán vào khung chat gửi cho Trạm.
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-ink">
              <span>Nội dung tin nhắn:</span>
              <button
                type="button"
                onClick={handleCopy}
                className="text-[#A1373B] hover:underline flex items-center gap-1 font-bold text-xs"
              >
                {copied ? (
                  <Check weight="bold" className="w-3.5 h-3.5 text-[#2C6779]" />
                ) : (
                  <Copy weight="duotone" className="w-3.5 h-3.5" />
                )}
                <span>{copied ? "Đã copy!" : "Copy nội dung"}</span>
              </button>
            </div>
            <textarea
              readOnly
              rows={4}
              value={messageContent}
              onClick={handleCopy}
              className="w-full p-3 rounded-xl bg-paper border-2 border-ink/25 text-xs font-mono text-ink focus:outline-none cursor-pointer"
            />
          </div>

          <div className="space-y-2.5 pt-2">
            {isMessenger ? (
              <>
                <a
                  href={MESSENGER_DIRECT_URL}
                  target="_blank"
                  rel="noreferrer"
                  onClick={handleCopy}
                  className="btn-tactile w-full py-3.5 px-4 bg-[#1877F2] hover:brightness-105 text-white font-bold text-xs uppercase tracking-wider rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2"
                >
                  <span className="w-5 h-5 rounded bg-white flex items-center justify-center">
                    <BrandIcon name="messenger" className="w-3.5 h-3.5" />
                  </span>
                  <span>1. Mở Chat Messenger Facebook</span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5" />
                </a>

                <div className="flex gap-2">
                  <a
                    href={MESSENGER_SHORT_URL}
                    target="_blank"
                    rel="noreferrer"
                    onClick={handleCopy}
                    className="btn-tactile flex-1 py-2.5 px-3 bg-paper hover:bg-paper-ink text-ink font-bold text-xs rounded-xl border border-ink/30 flex items-center justify-center gap-1.5 text-center"
                  >
                    <span>Mở link m.me</span>
                    <ArrowUpRight weight="bold" className="w-3 h-3 text-muted" />
                  </a>

                  <a
                    href={FACEBOOK_PAGE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-tactile flex-1 py-2.5 px-3 bg-paper hover:bg-paper-ink text-ink font-bold text-xs rounded-xl border border-ink/30 flex items-center justify-center gap-1.5 text-center"
                  >
                    <BrandIcon name="facebook" className="w-3.5 h-3.5" />
                    <span>Xem Fanpage</span>
                  </a>
                </div>
              </>
            ) : (
              <a
                href={ZALO_URL}
                target="_blank"
                rel="noreferrer"
                onClick={handleCopy}
                className="btn-tactile w-full py-3.5 px-4 bg-[#0068FF] hover:brightness-105 text-white font-bold text-xs uppercase tracking-wider rounded-xl border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2"
              >
                <span className="w-5 h-5 rounded bg-white flex items-center justify-center">
                  <BrandIcon name="zalo" className="w-4 h-4" />
                </span>
                <span>Mở Zalo Gửi Tin Nhắn</span>
                <ArrowUpRight weight="bold" className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 text-center text-xs font-bold text-muted hover:text-ink transition-colors"
            >
              Đóng cửa sổ này
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
