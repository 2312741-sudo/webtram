import React from "react";
import {
  getEffectiveGeminiApiKey,
  loadAiConfig,
  maskApiKey,
} from "@/lib/aiConfig";
import AdminAiClient from "./AdminAiClient";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  const [initialConfig, keyInfo] = await Promise.all([
    loadAiConfig(),
    getEffectiveGeminiApiKey(),
  ]);

  return (
    <AdminAiClient
      initialConfig={initialConfig}
      maskedKey={maskApiKey(keyInfo.key)}
      keySource={keyInfo.source}
      hasKey={Boolean(keyInfo.key)}
    />
  );
}
