import React from "react";
import { checkDatabaseHealth } from "@/lib/db";
import {
  getEffectiveTelegramBotToken,
  loadTelegramConfig,
  maskTelegramToken,
} from "@/lib/telegramNotifier";
import AdminNotificationsClient from "./AdminNotificationsClient";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const [config, tokenInfo, dbHealth] = await Promise.all([
    loadTelegramConfig(),
    getEffectiveTelegramBotToken(),
    checkDatabaseHealth(),
  ]);

  return (
    <AdminNotificationsClient
      initialConfig={JSON.parse(JSON.stringify(config))}
      hasToken={Boolean(tokenInfo.token)}
      maskedToken={maskTelegramToken(tokenInfo.token)}
      tokenSource={tokenInfo.source}
      dbHealth={dbHealth}
    />
  );
}
