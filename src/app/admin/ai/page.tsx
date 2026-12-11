import React from "react";
import { checkDatabaseHealth } from "@/lib/db";
import {
  getEffectiveGeminiApiKey,
  getEffectiveGroqApiKey,
  loadAiConfig,
  maskApiKey,
} from "@/lib/aiConfig";
import AdminAiClient from "./AdminAiClient";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  const [initialConfig, groqKeyInfo, geminiKeyInfo, dbHealth] = await Promise.all([
    loadAiConfig(),
    getEffectiveGroqApiKey(),
    getEffectiveGeminiApiKey(),
    checkDatabaseHealth(),
  ]);

  return (
    <AdminAiClient
      initialConfig={initialConfig}
      dbHealth={dbHealth}
      groqMaskedKey={maskApiKey(groqKeyInfo.key)}
      groqKeySource={groqKeyInfo.source}
      hasGroqKey={Boolean(groqKeyInfo.key)}
      geminiMaskedKey={maskApiKey(geminiKeyInfo.key)}
      geminiKeySource={geminiKeyInfo.source}
      hasGeminiKey={Boolean(geminiKeyInfo.key)}
    />
  );
}
