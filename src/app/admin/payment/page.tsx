import React from "react";
import { VIETNAM_BANKS, loadPaymentSettings } from "@/lib/paymentConfig";
import AdminPaymentClient from "./AdminPaymentClient";

export const dynamic = "force-dynamic";

export default async function AdminPaymentPage() {
  const settings = await loadPaymentSettings();
  return (
    <AdminPaymentClient
      initialSettings={JSON.parse(JSON.stringify(settings))}
      banks={VIETNAM_BANKS}
    />
  );
}
