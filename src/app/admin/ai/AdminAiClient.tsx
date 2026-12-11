"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Robot,
  Brain,
  Lightning,
  Sliders,
  Key,
  FloppyDisk,
  Plus,
  Trash,
  CheckCircle,
  WarningCircle,
  PaperPlaneTilt,
  ArrowsClockwise,
  SpinnerGap,
  Check,
  X,
  CaretDown,
  CaretUp,
  BookOpen,
  ChatCircleDots,
} from "@phosphor-icons/react/dist/ssr";
import {
  AiProvider,
  AiQaItem,
  AiTrainingConfig,
  AVAILABLE_GEMINI_MODELS,
  AVAILABLE_GROQ_MODELS,
  ChatApiResponseData,
  ChatAttemptLog,
  ChatHistoryMessage,
  ChatProductSummary,
  DEFAULT_PROVIDER_MODELS,
} from "@/lib/aiConfig";
import { formatVND } from "@/lib/utils";
import TramRibbon from "@/components/TramRibbon";

interface AdminAiClientProps {
  initialConfig: AiTrainingConfig;
  dbHealth?: { ok: boolean; error?: string };
  groqMaskedKey: string;
  groqKeySource: "db" | "env" | "none";
  hasGroqKey: boolean;
  geminiMaskedKey: string;
  geminiKeySource: "db" | "env" | "none";
  hasGeminiKey: boolean;
}

interface SandboxMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  modelUsed?: string;
  mode?: "groq" | "gemini" | "fallback";
  recommendedProducts?: ChatProductSummary[];
  attempts?: ChatAttemptLog[];
  isError?: boolean;
}

interface SaveFeedback {
  type: "success" | "warning" | "error";
  message: string;
  savedToDb?: boolean;
}

function getModelLabel(modelId: string): string {
  const found = [...AVAILABLE_GROQ_MODELS, ...AVAILABLE_GEMINI_MODELS].find(
    (m) => m.id === modelId
  );
  return found ? found.label : modelId;
}

function formatAttemptStatus(attempt: ChatAttemptLog): {
  label: string;
  badgeClass: string;
} {
  if (attempt.ok || attempt.status === 200) {
    return {
      label: "HTTP 200 OK",
      badgeClass: "bg-[#E7F5EC] text-[#1B5E3A] border-[#2D8A56]/40",
    };
  }
  if (attempt.status === 401) {
    return {
      label: "401 Sai API Key",
      badgeClass: "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/50",
    };
  }
  if (attempt.status === 402) {
    return {
      label: "402 Hết credit",
      badgeClass: "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/50",
    };
  }
  if (attempt.status === 429) {
    return {
      label: "429 Quá tải",
      badgeClass: "bg-[#FDF4E3] text-[#8C520D] border-[#EC9D38]/60",
    };
  }
  if (attempt.status) {
    return {
      label: `HTTP ${attempt.status}`,
      badgeClass: "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/40",
    };
  }
  return {
    label: "Lỗi kết nối",
    badgeClass: "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/40",
  };
}

export default function AdminAiClient({
  initialConfig,
  dbHealth,
  groqMaskedKey,
  groqKeySource,
  hasGroqKey,
  geminiMaskedKey,
  geminiKeySource,
  hasGeminiKey,
}: AdminAiClientProps) {
  const initialProvider: AiProvider =
    initialConfig.provider === "gemini" ? "gemini" : "groq";
  const initialDefaults = DEFAULT_PROVIDER_MODELS[initialProvider];

  const normalizedInitial: AiTrainingConfig = {
    ...initialConfig,
    provider: initialProvider,
    fallbackModels: [
      initialConfig.fallbackModels[0] || initialDefaults.fallbackModels[0],
      initialConfig.fallbackModels[1] || initialDefaults.fallbackModels[1],
    ],
  };

  const [config, setConfig] = useState<AiTrainingConfig>(normalizedInitial);

  const [groqKeyState, setGroqKeyState] = useState({
    maskedKey: groqMaskedKey,
    keySource: groqKeySource,
    hasKey: hasGroqKey,
  });
  const [geminiKeyState, setGeminiKeyState] = useState({
    maskedKey: geminiMaskedKey,
    keySource: geminiKeySource,
    hasKey: hasGeminiKey,
  });
  const [apiKeyInput, setApiKeyInput] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [isClearingKey, setIsClearingKey] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback | null>(null);

  const [isTestingModels, setIsTestingModels] = useState(false);
  const [modelTestResults, setModelTestResults] = useState<ChatAttemptLog[] | null>(null);
  const [modelTestError, setModelTestError] = useState<string | null>(null);

  const [newPromptInput, setNewPromptInput] = useState("");

  const [sandboxMessages, setSandboxMessages] = useState<SandboxMessage[]>([]);
  const [sandboxInput, setSandboxInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [expandedAttempts, setExpandedAttempts] = useState<Record<string, boolean>>({});
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sandboxMessages, isSendingChat]);

  const activeProvider: AiProvider =
    config.provider === "gemini" ? "gemini" : "groq";
  const activeModelsList =
    activeProvider === "groq" ? AVAILABLE_GROQ_MODELS : AVAILABLE_GEMINI_MODELS;
  const activeKeyState =
    activeProvider === "groq" ? groqKeyState : geminiKeyState;
  const currentMaskedKey = activeKeyState.maskedKey;
  const currentKeySource = activeKeyState.keySource;
  const currentHasKey = activeKeyState.hasKey;

  const activeChainLabel = [config.primaryModel, ...config.fallbackModels]
    .filter(Boolean)
    .join(" → ");

  const handleSwitchProvider = (nextProvider: AiProvider) => {
    if (nextProvider === activeProvider) return;
    const defaults = DEFAULT_PROVIDER_MODELS[nextProvider];
    setConfig((prev) => ({
      ...prev,
      provider: nextProvider,
      primaryModel: defaults.primaryModel,
      fallbackModels: [...defaults.fallbackModels],
    }));
    setApiKeyInput("");
    setModelTestResults(null);
    setModelTestError(null);
  };

  const updateFallbackAt = (index: 0 | 1, value: string) => {
    setConfig((prev) => {
      const next = [...prev.fallbackModels];
      next[index] = value;
      return { ...prev, fallbackModels: next };
    });
  };

  const applyKeyInfoFromResponse = (data: any) => {
    const payload = data?.data ?? data;
    if (
      typeof payload?.groqMaskedKey === "string" ||
      typeof payload?.hasGroqKey === "boolean"
    ) {
      setGroqKeyState((prev) => ({
        maskedKey:
          typeof payload.groqMaskedKey === "string"
            ? payload.groqMaskedKey
            : prev.maskedKey,
        keySource:
          payload.groqKeySource === "db" ||
          payload.groqKeySource === "env" ||
          payload.groqKeySource === "none"
            ? payload.groqKeySource
            : prev.keySource,
        hasKey:
          typeof payload.hasGroqKey === "boolean"
            ? payload.hasGroqKey
            : prev.hasKey,
      }));
    }
    if (
      typeof payload?.geminiMaskedKey === "string" ||
      typeof payload?.hasGeminiKey === "boolean"
    ) {
      setGeminiKeyState((prev) => ({
        maskedKey:
          typeof payload.geminiMaskedKey === "string"
            ? payload.geminiMaskedKey
            : prev.maskedKey,
        keySource:
          payload.geminiKeySource === "db" ||
          payload.geminiKeySource === "env" ||
          payload.geminiKeySource === "none"
            ? payload.geminiKeySource
            : prev.keySource,
        hasKey:
          typeof payload.hasGeminiKey === "boolean"
            ? payload.hasGeminiKey
            : prev.hasKey,
      }));
    }
  };

  const handleSaveConfig = async () => {
    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const trimmedKey = apiKeyInput.trim();
      const keyBody = trimmedKey
        ? activeProvider === "groq"
          ? { groqApiKeyOverride: trimmedKey }
          : { geminiApiKeyOverride: trimmedKey }
        : {};

      const res = await fetch("/api/admin/ai-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          ...keyBody,
        }),
      });

      const data = await res.json();
      if (!res.ok || data?.success === false) {
        setSaveFeedback({
          type: "error",
          message: data?.error || "Không thể lưu cấu hình AI. Vui lòng thử lại.",
        });
        return;
      }

      const payload = data?.data ?? data;
      const savedToDb =
        typeof payload?.savedToDb === "boolean" ? payload.savedToDb : true;

      if (payload?.config) {
        const respProvider: AiProvider =
          payload.config.provider === "gemini" ? "gemini" : "groq";
        const respDefaults = DEFAULT_PROVIDER_MODELS[respProvider];
        setConfig((prev) => ({
          ...prev,
          ...payload.config,
          provider: respProvider,
          fallbackModels: [
            payload.config.fallbackModels?.[0] || respDefaults.fallbackModels[0],
            payload.config.fallbackModels?.[1] || respDefaults.fallbackModels[1],
          ],
        }));
      }

      applyKeyInfoFromResponse(data);
      if (trimmedKey && savedToDb) {
        setApiKeyInput("");
      }

      setSaveFeedback({
        type: savedToDb ? "success" : "error",
        savedToDb,
        message: savedToDb
          ? `Đã lưu cấu hình Trợ lý AI (${
              activeProvider === "groq" ? "Groq 0đ" : "Gemini"
            }) vào cơ sở dữ liệu.`
          : "Không thể ghi cấu hình vào cơ sở dữ liệu. Vui lòng kiểm tra DATABASE_URL trên Vercel.",
      });
    } catch {
      setSaveFeedback({
        type: "error",
        message: "Lỗi kết nối máy chủ khi lưu cấu hình.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearKeyOverride = async () => {
    setIsClearingKey(true);
    setSaveFeedback(null);

    try {
      const clearBody =
        activeProvider === "groq"
          ? { clearGroqApiKeyOverride: true }
          : { clearGeminiApiKeyOverride: true };

      const res = await fetch("/api/admin/ai-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          ...clearBody,
        }),
      });

      const data = await res.json();
      if (!res.ok || data?.success === false) {
        setSaveFeedback({
          type: "error",
          message: data?.error || "Không thể xóa API Key ghi đè trong DB.",
        });
        return;
      }

      applyKeyInfoFromResponse(data);
      setApiKeyInput("");
      setSaveFeedback({
        type: "success",
        savedToDb: true,
        message: "Đã xóa khóa ghi đè trong DB và quay về sử dụng khóa từ .env (nếu có).",
      });
    } catch {
      setSaveFeedback({
        type: "error",
        message: "Lỗi kết nối khi xóa khóa ghi đè.",
      });
    } finally {
      setIsClearingKey(false);
    }
  };

  const handleTestModels = async () => {
    setIsTestingModels(true);
    setModelTestError(null);
    setModelTestResults(null);

    try {
      const modelsToTest = [config.primaryModel, ...config.fallbackModels].filter(Boolean);
      const res = await fetch("/api/admin/ai-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: activeProvider,
          models: modelsToTest,
          ...(apiKeyInput.trim() ? { testApiKey: apiKeyInput.trim() } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok || data?.success === false) {
        setModelTestError(
          data?.error ||
            `Không thể kiểm tra kết nối tới ${
              activeProvider === "groq" ? "Groq API" : "Gemini API"
            }.`
        );
        return;
      }

      const rawResults =
        data?.results ??
        data?.attempts ??
        (Array.isArray(data?.data)
          ? data.data
          : data?.data?.results ?? data?.data?.attempts);

      if (Array.isArray(rawResults)) {
        setModelTestResults(rawResults);
      } else {
        setModelTestError("Phản hồi kiểm tra không đúng định dạng danh sách.");
      }
    } catch {
      setModelTestError("Không thể kết nối tới endpoint kiểm tra model.");
    } finally {
      setIsTestingModels(false);
    }
  };

  const hasCreditDepleted402 = Boolean(
    modelTestResults?.some((item) => item.status === 402)
  );

  const handleAddQa = () => {
    setConfig((prev) => ({
      ...prev,
      qaPairs: [
        ...prev.qaPairs,
        { id: `qa-${Date.now()}`, question: "", answer: "" },
      ],
    }));
  };

  const handleUpdateQa = (
    id: string,
    field: keyof Pick<AiQaItem, "question" | "answer">,
    value: string
  ) => {
    setConfig((prev) => ({
      ...prev,
      qaPairs: prev.qaPairs.map((qa) =>
        qa.id === id ? { ...qa, [field]: value } : qa
      ),
    }));
  };

  const handleRemoveQa = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      qaPairs: prev.qaPairs.filter((qa) => qa.id !== id),
    }));
  };

  const handleAddPrompt = () => {
    const trimmed = newPromptInput.trim();
    if (!trimmed) return;
    if (config.suggestedPrompts.length >= 6) return;
    if (config.suggestedPrompts.includes(trimmed)) {
      setNewPromptInput("");
      return;
    }
    setConfig((prev) => ({
      ...prev,
      suggestedPrompts: [...prev.suggestedPrompts, trimmed],
    }));
    setNewPromptInput("");
  };

  const handleRemovePrompt = (index: number) => {
    setConfig((prev) => ({
      ...prev,
      suggestedPrompts: prev.suggestedPrompts.filter((_, idx) => idx !== index),
    }));
  };

  const handleSendSandbox = async (textOverride?: string) => {
    const text = (textOverride ?? sandboxInput).trim();
    if (!text || isSendingChat) return;

    const userMsg: SandboxMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    const messagesPayload: ChatHistoryMessage[] = [
      ...sandboxMessages
        .filter((m) => !m.isError)
        .map((m) => ({
          role: m.role,
          content: m.content,
        })),
      { role: "user", content: text },
    ];

    setSandboxMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setSandboxInput("");
    setIsSendingChat(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messagesPayload,
          testConfig: config,
        }),
      });

      const raw = await res.json();
      if (!res.ok || raw?.success === false) {
        setSandboxMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content:
              raw?.error || "Không nhận được phản hồi hợp lệ từ /api/chat.",
            isError: true,
          },
        ]);
        return;
      }

      const payload: ChatApiResponseData = raw?.data ?? raw;
      const msgId = `bot-${Date.now()}`;

      setSandboxMessages((prev) => [
        ...prev,
        {
          id: msgId,
          role: "assistant",
          content: payload.reply || "(Không có nội dung trả lời)",
          modelUsed: payload.modelUsed,
          mode: payload.mode,
          recommendedProducts: payload.recommendedProducts || [],
          attempts: payload.attempts || [],
        },
      ]);

      if (payload.mode === "fallback" && payload.attempts?.length) {
        setExpandedAttempts((prev) => ({ ...prev, [msgId]: true }));
      }
    } catch {
      setSandboxMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Lỗi kết nối tới phòng thử nghiệm /api/chat.",
          isError: true,
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const toggleAttempts = (msgId: string) => {
    setExpandedAttempts((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const keySourceBadge =
    currentKeySource === "db"
      ? {
          text: "Ghi đè trong DB",
          className: "bg-[#FDF4E3] text-[#8C520D] border-[#EC9D38]/60",
        }
      : currentKeySource === "env"
        ? {
            text: "Từ .env",
            className: "bg-[#E8F1F4] text-[#1E4B59] border-[#2C6779]/40",
          }
        : {
            text: "Chưa cấu hình",
            className: "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/40",
          };

  return (
    <div className="space-y-6">
      {/* Sticky Top Header */}
      <div className="sticky top-2 z-20 bg-paper-card/95 backdrop-blur-sm rounded-2xl border-2 border-ink shadow-tram-card p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#A1373B] tracking-wider">
              <Robot weight="duotone" className="w-4 h-4" />
              <span>AI Studio • Trạm Đà Lạt</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
              Huấn Luyện & Cấu Hình Trợ Lý AI
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold uppercase ${
                  config.enabled
                    ? "bg-[#E7F5EC] text-[#1B5E3A] border-[#2D8A56]/40"
                    : "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/40"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    config.enabled ? "bg-[#2D8A56]" : "bg-[#A1373B]"
                  }`}
                />
                {config.enabled ? "Đang bật trên web" : "Đang tạm tắt"}
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#2C6779]/40 bg-[#E8F1F4] text-[#1E4B59] text-xs font-bold">
                <Lightning weight="duotone" className="w-3.5 h-3.5 text-[#2C6779]" />
                <span className="font-mono text-[11px]">{activeChainLabel}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSaveConfig}
              disabled={isSaving}
              className="btn-tactile px-5 py-3 bg-[#A1373B] hover:bg-[#7E2930] disabled:opacity-60 text-white rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center gap-2"
            >
              {isSaving ? (
                <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
              ) : (
                <FloppyDisk weight="duotone" className="w-4 h-4" />
              )}
              <span>{isSaving ? "Đang Lưu..." : "Lưu Cấu Hình"}</span>
            </button>
          </div>
        </div>

        {saveFeedback && (
          <div
            className={`mt-4 px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 ${
              saveFeedback.type === "success"
                ? "bg-[#E7F5EC] text-[#1B5E3A] border-[#2D8A56]/40"
                : saveFeedback.type === "warning"
                  ? "bg-[#FDF4E3] text-[#8C520D] border-[#EC9D38]/60"
                  : "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/40"
            }`}
          >
            <div className="flex items-center gap-2">
              {saveFeedback.type === "success" ? (
                <CheckCircle weight="duotone" className="w-4 h-4 shrink-0" />
              ) : (
                <WarningCircle weight="duotone" className="w-4 h-4 shrink-0" />
              )}
              <span>{saveFeedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveFeedback(null)}
              aria-label="Đóng thông báo"
              className="p-0.5 hover:opacity-70 transition-opacity"
            >
              <X weight="bold" className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {dbHealth && !dbHealth.ok && (
        <div className="p-4 rounded-2xl border-2 border-[#A1373B] bg-[#FAECEC] text-[#7E2930] text-xs sm:text-sm font-bold flex items-start gap-2.5 shadow-xs">
          <WarningCircle weight="duotone" className="w-5 h-5 text-[#A1373B] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div>Cảnh báo kết nối Cơ sở dữ liệu (DB chưa sẵn sàng để lưu):</div>
            <p className="font-medium text-xs leading-relaxed">
              {dbHealth.error || "Không thể kết nối cơ sở dữ liệu PostgreSQL."}
            </p>
          </div>
        </div>
      )}

      {/* 12-Column Responsive Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 7 COLUMNS: Training Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Trạng thái & Chào hỏi */}
          <section className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="px-6 py-4 bg-[#FDF4E3] border-b border-ink/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sliders weight="duotone" className="w-5 h-5 text-[#A1373B]" />
                <h2 className="font-serif text-lg font-semibold text-ink">
                  1. Trạng Thái & Chào Hỏi
                </h2>
              </div>
              <span className="text-[11px] font-bold uppercase text-muted">
                Cơ bản
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border-2 border-ink/20 bg-paper">
                <div>
                  <div className="text-sm font-bold text-ink">
                    Bật / Tắt AI Chat trên website
                  </div>
                  <p className="text-xs text-muted mt-0.5">
                    Hiển thị bong bóng tư vấn và đặt món tự động cho khách hàng.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={config.enabled}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="sr-only"
                  />
                  <span
                    className={`w-12 h-7 rounded-full border-2 border-ink p-0.5 flex items-center transition-colors ${
                      config.enabled ? "bg-[#2C6779] justify-end" : "bg-ink/15 justify-start"
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-paper-card border border-ink shadow-sm flex items-center justify-center">
                      {config.enabled ? (
                        <Check weight="bold" className="w-3 h-3 text-[#2C6779]" />
                      ) : (
                        <X weight="bold" className="w-3 h-3 text-muted" />
                      )}
                    </span>
                  </span>
                  <span className="text-xs font-bold uppercase text-ink min-w-[36px]">
                    {config.enabled ? "Bật" : "Tắt"}
                  </span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="ai-assistant-name"
                  className="block text-xs font-bold uppercase text-ink mb-1.5"
                >
                  Tên trợ lý
                </label>
                <input
                  id="ai-assistant-name"
                  type="text"
                  value={config.assistantName}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, assistantName: e.target.value }))
                  }
                  placeholder="Ví dụ: Trợ lý Trạm Đà Lạt"
                  className="w-full px-4 py-2.5 rounded-xl border-2 border-ink bg-paper text-sm font-semibold text-ink focus:outline-none focus:border-[#2C6779]"
                />
              </div>

              <div>
                <label
                  htmlFor="ai-welcome-message"
                  className="block text-xs font-bold uppercase text-ink mb-1.5"
                >
                  Lời chào mở đầu
                </label>
                <textarea
                  id="ai-welcome-message"
                  rows={3}
                  value={config.welcomeMessage}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, welcomeMessage: e.target.value }))
                  }
                  placeholder="Lời chào đầu tiên khi khách mở khung chat..."
                  className="w-full px-4 py-2.5 rounded-xl border-2 border-ink bg-paper text-sm font-medium text-ink focus:outline-none focus:border-[#2C6779]"
                />
              </div>
            </div>
          </section>

          {/* 2. Nhà cung cấp AI (Groq 0đ / Gemini), Dự phòng nghẽn (Failover) & API Key */}
          <section className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="px-6 py-4 bg-[#E8F1F4] border-b border-ink/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Lightning weight="duotone" className="w-5 h-5 text-[#2C6779]" />
                <h2 className="font-serif text-lg font-semibold text-ink">
                  2. Nhà Cung Cấp AI (Groq 0đ / Gemini), Dự Phòng Nghẽn &amp; API Key
                </h2>
              </div>
              <span className="text-[11px] font-bold uppercase text-[#1E4B59]">
                Failover 3 Tầng
              </span>
            </div>

            <div className="p-6 space-y-5">
              {/* Provider Switcher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleSwitchProvider("groq")}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-colors ${
                    activeProvider === "groq"
                      ? "bg-[#E7F5EC] border-[#1B5E3A] shadow-xs"
                      : "bg-paper border-ink/25 hover:border-ink"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-ink">
                      Groq Cloud (Miễn phí 0đ)
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#1B5E3A] text-white text-[10px] font-bold uppercase">
                      Khuyên dùng
                    </span>
                  </div>
                  <p className="text-[11px] text-muted mt-1 leading-snug">
                    Không cần thẻ ngân hàng • Miễn phí ~1.000+ lượt/ngày • Trả lời dưới 1 giây.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchProvider("gemini")}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-colors ${
                    activeProvider === "gemini"
                      ? "bg-[#E8F1F4] border-[#2C6779] shadow-xs"
                      : "bg-paper border-ink/25 hover:border-ink"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-ink">
                      Google Gemini
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-ink/10 text-ink text-[10px] font-bold uppercase">
                      Tùy chọn
                    </span>
                  </div>
                  <p className="text-[11px] text-muted mt-1 leading-snug">
                    Dùng khi bạn có key AI Studio Free Tier hoặc tài khoản có credit.
                  </p>
                </button>
              </div>

              {/* Primary & Fallbacks */}
              <div className="grid grid-cols-1 gap-4">
                <div className="p-4 rounded-2xl border-2 border-[#2C6779]/40 bg-[#E8F1F4]/60">
                  <label
                    htmlFor="primary-model"
                    className="block text-xs font-bold uppercase text-[#1E4B59] mb-1.5"
                  >
                    Model Chính (Tầng 1 •{" "}
                    {activeProvider === "groq" ? "Groq" : "Gemini"})
                  </label>
                  <select
                    id="primary-model"
                    value={config.primaryModel}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, primaryModel: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-ink bg-paper-card text-sm font-bold text-ink focus:outline-none"
                  >
                    {activeModelsList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} ({m.id}) — {m.tier}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-[#1E4B59] mt-1.5 font-medium">
                    {activeModelsList.find((m) => m.id === config.primaryModel)
                      ?.description || "Model xử lý chính mặc định."}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border-2 border-ink/20 bg-paper">
                    <label
                      htmlFor="fallback-model-1"
                      className="block text-xs font-bold uppercase text-ink mb-1.5"
                    >
                      Dự phòng #1 (Tầng 2)
                    </label>
                    <select
                      id="fallback-model-1"
                      value={
                        config.fallbackModels[0] ||
                        DEFAULT_PROVIDER_MODELS[activeProvider].fallbackModels[0]
                      }
                      onChange={(e) => updateFallbackAt(0, e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border-2 border-ink bg-paper-card text-sm font-semibold text-ink focus:outline-none"
                    >
                      {activeModelsList.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} ({m.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-4 rounded-2xl border-2 border-ink/20 bg-paper">
                    <label
                      htmlFor="fallback-model-2"
                      className="block text-xs font-bold uppercase text-ink mb-1.5"
                    >
                      Dự phòng #2 (Tầng 3)
                    </label>
                    <select
                      id="fallback-model-2"
                      value={
                        config.fallbackModels[1] ||
                        DEFAULT_PROVIDER_MODELS[activeProvider].fallbackModels[1]
                      }
                      onChange={(e) => updateFallbackAt(1, e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border-2 border-ink bg-paper-card text-sm font-semibold text-ink focus:outline-none"
                    >
                      {activeModelsList.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} ({m.id})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* API Key Card */}
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-ink bg-[#FDF4E3]/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Key weight="duotone" className="w-4 h-4 text-[#8C520D]" />
                    <span className="text-xs font-bold uppercase text-ink">
                      {activeProvider === "groq"
                        ? "Groq API Key (Miễn phí 0đ)"
                        : "Gemini API Key"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${keySourceBadge.className}`}
                    >
                      {keySourceBadge.text}
                    </span>
                    {currentHasKey && currentMaskedKey && (
                      <code className="px-2.5 py-0.5 rounded-lg bg-paper-card border border-ink/25 text-xs font-mono font-bold text-ink">
                        {currentMaskedKey}
                      </code>
                    )}
                  </div>
                </div>

                {activeProvider === "groq" && !currentHasKey && (
                  <div className="p-3 rounded-xl bg-[#E7F5EC] border border-[#2D8A56]/40 text-xs text-[#1B5E3A] leading-relaxed">
                    <strong>Cách lấy Groq API Key miễn phí 0đ (30 giây):</strong>{" "}
                    Mở{" "}
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold underline text-[#1B5E3A] hover:text-ink"
                    >
                      https://console.groq.com/keys
                    </a>{" "}
                    → Đăng nhập bằng Gmail → bấm <strong>Create API Key</strong> → dán mã bắt đầu bằng{" "}
                    <code className="font-mono font-bold">gsk_...</code> vào ô bên dưới rồi bấm{" "}
                    <strong>Lưu Cấu Hình</strong> (không cần nhập thẻ).
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="password"
                    autoComplete="off"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={
                      activeProvider === "groq"
                        ? "Dán Groq API Key (gsk_...) để lưu vào DB..."
                        : "Dán Gemini API Key mới để ghi đè vào DB (tùy chọn)..."
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-ink bg-paper-card text-sm font-mono text-ink focus:outline-none focus:border-[#2C6779]"
                  />
                  {currentKeySource === "db" && (
                    <button
                      type="button"
                      onClick={handleClearKeyOverride}
                      disabled={isClearingKey}
                      className="btn-tactile px-3.5 py-2.5 rounded-xl border-2 border-ink bg-paper-card hover:bg-[#FAECEC] text-[#A1373B] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0"
                    >
                      {isClearingKey ? (
                        <SpinnerGap weight="bold" className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash weight="bold" className="w-3.5 h-3.5" />
                      )}
                      <span>Xóa ghi đè DB (về .env)</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-muted leading-relaxed">
                  Khóa hiện tại được bảo mật trên máy chủ và không hiển thị toàn văn. Nếu nhập khóa mới, hãy bấm{" "}
                  <strong className="text-ink">Lưu Cấu Hình</strong> để lưu ghi đè, hoặc bấm kiểm tra bên dưới để thử khóa vừa dán.
                </p>
              </div>

              {/* 3-Tier Connection Test */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleTestModels}
                    disabled={isTestingModels}
                    className="btn-tactile px-4 py-2.5 bg-[#2C6779] hover:bg-[#1E4B59] disabled:opacity-60 text-white rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center gap-2"
                  >
                    {isTestingModels ? (
                      <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowsClockwise weight="bold" className="w-4 h-4" />
                    )}
                    <span>
                      {isTestingModels
                        ? "Đang kiểm tra 3 tầng..."
                        : "Kiểm tra kết nối 3 tầng Model"}
                    </span>
                  </button>

                  {apiKeyInput.trim() && (
                    <span className="text-[11px] font-bold text-[#8C520D] bg-[#FDF4E3] px-2.5 py-1 rounded-lg border border-[#EC9D38]/50">
                      Sẽ test bằng API Key vừa nhập
                    </span>
                  )}
                </div>

                {modelTestError && (
                  <div className="p-3.5 rounded-xl border border-[#A1373B]/40 bg-[#FAECEC] text-[#7E2930] text-xs font-bold flex items-center gap-2">
                    <WarningCircle weight="duotone" className="w-4 h-4 shrink-0" />
                    <span>{modelTestError}</span>
                  </div>
                )}

                {modelTestResults && (
                  <div className="space-y-2.5 p-4 rounded-2xl border-2 border-ink/20 bg-paper">
                    <div className="text-xs font-bold uppercase text-muted">
                      Kết quả kiểm tra trực tiếp
                    </div>
                    <div className="space-y-2">
                      {modelTestResults.map((attempt, idx) => {
                        const statusMeta = formatAttemptStatus(attempt);
                        const tierName =
                          idx === 0
                            ? "Tầng 1 (Chính)"
                            : `Tầng ${idx + 1} (Dự phòng #${idx})`;
                        return (
                          <div
                            key={`${attempt.model}-${idx}`}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-ink/15 bg-paper-card"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-paper border border-ink/15 text-ink">
                                  {tierName}
                                </span>
                                <span className="font-bold text-sm text-ink">
                                  {getModelLabel(attempt.model)}
                                </span>
                                <code className="text-[11px] font-mono text-muted">
                                  {attempt.model}
                                </code>
                              </div>
                              {!attempt.ok && (attempt.error || (attempt as any).message) && (
                                <p className="text-xs text-[#7E2930] mt-1 break-words">
                                  {attempt.error || (attempt as any).message}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                              <span className="px-2 py-1 rounded-lg bg-paper border border-ink/15 text-[11px] font-mono font-semibold text-muted">
                                {attempt.latencyMs}ms
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {hasCreditDepleted402 && (
                      <div className="p-3.5 rounded-xl border-2 border-[#A1373B]/40 bg-[#FAECEC] text-[#7E2930] text-xs space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <WarningCircle weight="duotone" className="w-4 h-4 shrink-0" />
                          <span>Tài khoản Gemini API đang hết credit (HTTP 402)</span>
                        </div>
                        <p className="leading-relaxed">
                          Hệ thống đã tự bảo vệ bằng tầng dự phòng. Để dùng model Gemini trực tiếp, vui lòng kiểm tra Billing / Credit tại{" "}
                          <a
                            href="https://ai.studio/projects"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold underline text-[#A1373B] hover:text-[#7E2930]"
                          >
                            https://ai.studio/projects
                          </a>
                          .
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 3. Huấn luyện Tính cách & Kiến thức quán */}
          <section className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="px-6 py-4 bg-[#FDF4E3] border-b border-ink/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Brain weight="duotone" className="w-5 h-5 text-[#A1373B]" />
                <h2 className="font-serif text-lg font-semibold text-ink">
                  3. Huấn Luyện Tính Cách & Kiến Thức Quán
                </h2>
              </div>
              <span className="text-[11px] font-bold uppercase text-muted">
                System Prompt
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-3.5 rounded-2xl border border-[#2C6779]/40 bg-[#E8F1F4] text-[#1E4B59] text-xs font-medium flex items-start gap-2.5">
                <BookOpen weight="duotone" className="w-4 h-4 shrink-0 mt-0.5 text-[#2C6779]" />
                <div>
                  Danh mục món ăn, nhóm món và giá bán đang bán được đồng bộ{" "}
                  <strong className="font-bold">tự động</strong> từ trang{" "}
                  <Link
                    href="/admin/products"
                    className="font-bold underline text-[#2C6779] hover:text-[#13343E]"
                  >
                    Quản Lý Món Ăn (/admin/products)
                  </Link>
                  . Bạn không cần nhập tay lại menu ở đây.
                </div>
              </div>

              <div>
                <label
                  htmlFor="ai-persona"
                  className="block text-xs font-bold uppercase text-ink mb-1.5"
                >
                  Tính cách & Luật chốt đơn (Persona)
                </label>
                <textarea
                  id="ai-persona"
                  rows={5}
                  value={config.persona}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, persona: e.target.value }))
                  }
                  placeholder="Hướng dẫn giọng điệu, cách xưng hô, quy tắc gợi ý món kèm và trích xuất thông tin chốt đơn..."
                  className="w-full px-4 py-3 rounded-xl border-2 border-ink bg-paper text-sm font-medium text-ink leading-relaxed focus:outline-none focus:border-[#2C6779]"
                />
              </div>

              <div>
                <label
                  htmlFor="ai-knowledge-base"
                  className="block text-xs font-bold uppercase text-ink mb-1.5"
                >
                  Kho kiến thức quán (Knowledge Base)
                </label>
                <textarea
                  id="ai-knowledge-base"
                  rows={7}
                  value={config.knowledgeBase}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, knowledgeBase: e.target.value }))
                  }
                  placeholder="Giờ mở cửa, 3 chi nhánh Đà Lạt, chính sách giao hàng, VietQR, hotline..."
                  className="w-full px-4 py-3 rounded-xl border-2 border-ink bg-paper text-sm font-medium text-ink leading-relaxed focus:outline-none focus:border-[#2C6779]"
                />
              </div>
            </div>
          </section>

          {/* 4. Hội thoại & Câu hỏi mẫu (qaPairs) + Gợi ý nhanh (suggestedPrompts) */}
          <section className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden">
            <TramRibbon height="h-1" />
            <div className="px-6 py-4 bg-[#E8F1F4] border-b border-ink/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ChatCircleDots weight="duotone" className="w-5 h-5 text-[#2C6779]" />
                <h2 className="font-serif text-lg font-semibold text-ink">
                  4. Hội Thoại Mẫu (Q&A) & Gợi Ý Nhanh
                </h2>
              </div>
              <span className="text-[11px] font-bold uppercase text-[#1E4B59]">
                {config.qaPairs.length} cặp Q&A
              </span>
            </div>

            <div className="p-6 space-y-6">
              {/* Q&A Pairs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase text-ink tracking-wider">
                    Cặp Câu Hỏi & Trả Lời Mẫu ({config.qaPairs.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddQa}
                    className="btn-tactile px-3 py-1.5 bg-[#FDF4E3] hover:bg-[#EC9D38]/25 text-ink rounded-xl border-2 border-ink text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus weight="bold" className="w-3.5 h-3.5" />
                    <span>+ Thêm cặp Q&A</span>
                  </button>
                </div>

                {config.qaPairs.length === 0 ? (
                  <div className="p-6 text-center rounded-2xl border border-dashed border-ink/30 text-xs text-muted">
                    Chưa có cặp Q&A mẫu nào. Nhấn &quot;+ Thêm cặp Q&A&quot; để thêm câu trả lời chuẩn cho trợ lý.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {config.qaPairs.map((qa, idx) => (
                      <div
                        key={qa.id}
                        className="p-4 rounded-2xl border-2 border-ink/20 bg-paper space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase text-[#2C6779]">
                            Mẫu #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveQa(qa.id)}
                            aria-label={`Xóa cặp Q&A #${idx + 1}`}
                            className="p-1.5 rounded-lg text-[#A1373B] hover:bg-[#FAECEC] transition-colors"
                          >
                            <Trash weight="duotone" className="w-4 h-4" />
                          </button>
                        </div>

                        <input
                          type="text"
                          value={qa.question}
                          onChange={(e) =>
                            handleUpdateQa(qa.id, "question", e.target.value)
                          }
                          placeholder="Câu hỏi khách thường gặp..."
                          className="w-full px-3.5 py-2 rounded-xl border border-ink/30 bg-paper-card text-sm font-bold text-ink focus:outline-none focus:border-[#2C6779]"
                        />

                        <textarea
                          rows={2}
                          value={qa.answer}
                          onChange={(e) =>
                            handleUpdateQa(qa.id, "answer", e.target.value)
                          }
                          placeholder="Câu trả lời mẫu của Trạm..."
                          className="w-full px-3.5 py-2 rounded-xl border border-ink/30 bg-paper-card text-sm font-medium text-ink focus:outline-none focus:border-[#2C6779]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Suggested Prompts */}
              <div className="pt-4 border-t border-ink/15 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase text-ink tracking-wider">
                    Gợi ý nhanh cho khách ({config.suggestedPrompts.length}/6)
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {config.suggestedPrompts.map((prompt, idx) => (
                    <span
                      key={`${prompt}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-ink/30 bg-[#FDF4E3] text-xs font-semibold text-ink"
                    >
                      <span>{prompt}</span>
                      <button
                        type="button"
                        onClick={() => handleRemovePrompt(idx)}
                        aria-label={`Xóa gợi ý ${prompt}`}
                        className="p-0.5 rounded hover:bg-[#FAECEC] text-[#A1373B] transition-colors"
                      >
                        <X weight="bold" className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPromptInput}
                    onChange={(e) => setNewPromptInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddPrompt();
                      }
                    }}
                    disabled={config.suggestedPrompts.length >= 6}
                    placeholder={
                      config.suggestedPrompts.length >= 6
                        ? "Đã đạt tối đa 6 gợi ý nhanh"
                        : "Nhập câu gợi ý mới rồi bấm Thêm..."
                    }
                    className="flex-1 px-3.5 py-2 rounded-xl border-2 border-ink bg-paper text-sm font-medium text-ink focus:outline-none focus:border-[#2C6779] disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={handleAddPrompt}
                    disabled={
                      !newPromptInput.trim() || config.suggestedPrompts.length >= 6
                    }
                    className="btn-tactile px-4 py-2 bg-[#2C6779] hover:bg-[#1E4B59] disabled:opacity-50 text-white rounded-xl border-2 border-ink text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <Plus weight="bold" className="w-3.5 h-3.5" />
                    <span>Thêm</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 5. Bottom Save Action Card */}
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-ink">
                  Hoàn tất huấn luyện Trợ Lý AI
                </div>
                <p className="text-xs text-muted">
                  Thử nghiệm bản nháp ở cột bên phải trước khi bấm lưu chính thức lên website.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveConfig}
                disabled={isSaving}
                className="btn-tactile px-6 py-3 bg-[#A1373B] hover:bg-[#7E2930] disabled:opacity-60 text-white rounded-xl text-xs font-bold uppercase tracking-wider border-2 border-ink shadow-[0_3px_0_#181C1F] flex items-center justify-center gap-2 shrink-0"
              >
                {isSaving ? (
                  <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                ) : (
                  <FloppyDisk weight="duotone" className="w-4 h-4" />
                )}
                <span>
                  {isSaving ? "Đang lưu..." : "Lưu Cấu Hình Huấn Luyện"}
                </span>
              </button>
            </div>

            {saveFeedback && (
              <div
                className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                  saveFeedback.type === "success"
                    ? "bg-[#E7F5EC] text-[#1B5E3A] border-[#2D8A56]/40"
                    : saveFeedback.type === "warning"
                      ? "bg-[#FDF4E3] text-[#8C520D] border-[#EC9D38]/60"
                      : "bg-[#FAECEC] text-[#7E2930] border-[#A1373B]/40"
                }`}
              >
                {saveFeedback.type === "success" ? (
                  <CheckCircle weight="duotone" className="w-4 h-4 shrink-0" />
                ) : (
                  <WarningCircle weight="duotone" className="w-4 h-4 shrink-0" />
                )}
                <span>{saveFeedback.message}</span>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 5 COLUMNS: Live Sandbox Test Chat */}
        <div className="lg:col-span-5 lg:sticky lg:top-32">
          <div className="bg-paper-card rounded-3xl border-2 border-ink shadow-tram-card overflow-hidden flex flex-col h-[700px] max-h-[82vh]">
            <TramRibbon height="h-1" />

            {/* Sandbox Header */}
            <div className="px-5 py-4 bg-ink text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#EC9D38] text-ink flex items-center justify-center shrink-0 border border-white/20">
                  <Robot weight="duotone" className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-base font-semibold text-[#EC9D38] truncate">
                    Phòng Thử Nghiệm AI Trực Tiếp
                  </h2>
                  <p className="text-[11px] text-white/75 truncate">
                    Chạy thử theo bản nháp chưa cần lưu ({config.assistantName || "Trợ lý"})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSandboxMessages([]);
                  setExpandedAttempts({});
                }}
                title="Làm mới hội thoại thử"
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1 transition-colors shrink-0"
              >
                <ArrowsClockwise weight="bold" className="w-3.5 h-3.5" />
                <span>Xóa chat</span>
              </button>
            </div>

            {/* Sandbox Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-paper/70">
              {/* Live Welcome Message Preview */}
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#2C6779] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Robot weight="duotone" className="w-4 h-4" />
                </div>
                <div className="max-w-[88%] space-y-1.5">
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-paper-card border border-ink/20 text-xs sm:text-sm text-ink leading-relaxed shadow-sm">
                    {config.welcomeMessage || "Chào bạn! Trạm Đà Lạt có thể giúp gì cho bạn?"}
                  </div>
                  <div className="text-[10px] font-bold uppercase text-muted px-1">
                    Lời chào mở đầu (Bản nháp)
                  </div>
                </div>
              </div>

              {/* Conversation Messages */}
              {sandboxMessages.map((msg) => {
                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tr-sm bg-[#2C6779] text-white text-xs sm:text-sm font-medium leading-relaxed border border-ink">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                const isExpanded = Boolean(expandedAttempts[msg.id]);

                return (
                  <div key={msg.id} className="flex items-start gap-2.5">
                    <div
                      className={`w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0 mt-0.5 ${
                        msg.isError ? "bg-[#A1373B]" : "bg-[#2C6779]"
                      }`}
                    >
                      {msg.isError ? (
                        <WarningCircle weight="duotone" className="w-4 h-4" />
                      ) : (
                        <Robot weight="duotone" className="w-4 h-4" />
                      )}
                    </div>

                    <div className="max-w-[90%] space-y-2 min-w-0">
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl rounded-tl-sm border text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                          msg.isError
                            ? "bg-[#FAECEC] border-[#A1373B]/40 text-[#7E2930] font-semibold"
                            : "bg-paper-card border-ink/20 text-ink shadow-sm"
                        }`}
                      >
                        {msg.content}
                      </div>

                      {/* Model & Mode Telemetry */}
                      {!msg.isError && (msg.modelUsed || msg.mode) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${
                              msg.mode === "groq" || msg.mode === "gemini"
                                ? "bg-[#E7F5EC] text-[#1B5E3A] border-[#2D8A56]/40"
                                : "bg-[#FDF4E3] text-[#8C520D] border-[#EC9D38]/60"
                            }`}
                          >
                            {msg.mode === "groq"
                              ? "Groq"
                              : msg.mode === "gemini"
                                ? "Gemini"
                                : "Fallback"}
                          </span>
                          {msg.modelUsed && (
                            <code className="px-2 py-0.5 rounded-md bg-paper-card border border-ink/15 text-[10px] font-mono font-bold text-ink">
                              {msg.modelUsed}
                            </code>
                          )}
                        </div>
                      )}

                      {/* Recommended Products Pills */}
                      {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.recommendedProducts.map((prod) => (
                            <span
                              key={prod.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#2C6779]/35 bg-[#E8F1F4] text-[11px] font-bold text-[#1E4B59]"
                            >
                              <span>{prod.name}</span>
                              <span className="text-[#A1373B]">
                                {formatVND(prod.price)}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Expandable Failover Attempts Log */}
                      {msg.attempts && msg.attempts.length > 0 && (
                        <div className="rounded-xl border border-ink/20 bg-paper-card overflow-hidden">
                          <button
                            type="button"
                            onClick={() => toggleAttempts(msg.id)}
                            className="w-full px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-bold text-ink hover:bg-[#FDF4E3]/70 transition-colors"
                          >
                            <span className="flex items-center gap-1.5">
                              <Lightning weight="duotone" className="w-3.5 h-3.5 text-[#EC9D38]" />
                              <span>
                                Nhật ký chuyển tầng (Failover Attempts: {msg.attempts.length})
                              </span>
                            </span>
                            {isExpanded ? (
                              <CaretUp weight="bold" className="w-3.5 h-3.5 text-muted" />
                            ) : (
                              <CaretDown weight="bold" className="w-3.5 h-3.5 text-muted" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="px-3 pb-2.5 pt-1 border-t border-ink/10 space-y-1.5">
                              {msg.attempts.map((att, aIdx) => {
                                const badge = formatAttemptStatus(att);
                                return (
                                  <div
                                    key={`${att.model}-${aIdx}`}
                                    className="text-[11px] flex flex-col gap-0.5 py-1 border-b last:border-b-0 border-ink/10"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <code className="font-mono font-bold text-ink truncate">
                                        {aIdx + 1}. {att.model}
                                      </code>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <span
                                          className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badge.badgeClass}`}
                                        >
                                          {badge.label}
                                        </span>
                                        <span className="font-mono text-[10px] text-muted">
                                          {att.latencyMs}ms
                                        </span>
                                      </div>
                                    </div>
                                    {!att.ok && att.error && (
                                      <div className="text-[10px] text-[#7E2930] break-words">
                                        {att.error}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {msg.mode === "fallback" && msg.modelUsed && (
                                <div className="text-[10px] font-bold text-[#8C520D] pt-0.5">
                                  Đã chuyển về tầng dự phòng nội bộ: {msg.modelUsed}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isSendingChat && (
                <div className="flex items-center gap-2 text-xs font-semibold text-muted px-1">
                  <SpinnerGap weight="bold" className="w-4 h-4 animate-spin text-[#2C6779]" />
                  <span>Đang gọi chuỗi model ({config.primaryModel})...</span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Suggested Prompt Quick Chips */}
            {config.suggestedPrompts.length > 0 && (
              <div className="px-4 py-2.5 border-t border-ink/15 bg-[#FDF4E3]/60 flex gap-1.5 overflow-x-auto">
                {config.suggestedPrompts.map((prompt, idx) => (
                  <button
                    key={`chip-${idx}`}
                    type="button"
                    disabled={isSendingChat}
                    onClick={() => handleSendSandbox(prompt)}
                    className="shrink-0 px-2.5 py-1 rounded-lg border border-ink/25 bg-paper-card hover:bg-[#E8F1F4] hover:border-[#2C6779] text-[11px] font-semibold text-ink transition-colors disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Sandbox Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendSandbox();
              }}
              className="p-3.5 border-t-2 border-ink bg-paper-card flex items-center gap-2"
            >
              <input
                type="text"
                value={sandboxInput}
                onChange={(e) => setSandboxInput(e.target.value)}
                disabled={isSendingChat}
                placeholder="Nhập tin nhắn thử nghiệm với bản nháp..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-ink bg-paper text-sm font-medium text-ink focus:outline-none focus:border-[#2C6779] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSendingChat || !sandboxInput.trim()}
                aria-label="Gửi tin nhắn thử"
                className="btn-tactile px-4 py-2.5 bg-[#A1373B] hover:bg-[#7E2930] disabled:opacity-50 text-white rounded-xl border-2 border-ink shadow-[0_2px_0_#181C1F] flex items-center gap-1.5 text-xs font-bold uppercase"
              >
                <PaperPlaneTilt weight="duotone" className="w-4 h-4" />
                <span>Gửi</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
