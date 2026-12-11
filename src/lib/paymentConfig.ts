import { db, diagnoseDbError } from "@/lib/db";
import {
  DEFAULT_PAYMENT_SETTINGS,
  sanitizePaymentSettings,
  type PaymentSettings,
} from "@/lib/paymentShared";

export * from "@/lib/paymentShared";

const SETTING_KEY_PAYMENT = "payment_settings";

export async function loadPaymentSettings(): Promise<PaymentSettings> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SETTING_KEY_PAYMENT },
    });
    if (row?.value) {
      return sanitizePaymentSettings(JSON.parse(row.value));
    }
  } catch (error) {
    console.warn("Could not load payment settings from DB, using defaults:", error);
  }
  return { ...DEFAULT_PAYMENT_SETTINGS };
}

export async function savePaymentSettings(
  settings: PaymentSettings
): Promise<{ savedToDb: boolean; dbError?: string }> {
  const clean = sanitizePaymentSettings(settings);
  try {
    await db.setting.upsert({
      where: { key: SETTING_KEY_PAYMENT },
      update: { value: JSON.stringify(clean) },
      create: {
        key: SETTING_KEY_PAYMENT,
        value: JSON.stringify(clean),
      },
    });
    return { savedToDb: true };
  } catch (error) {
    console.warn("Could not save payment settings to DB:", error);
    return { savedToDb: false, dbError: diagnoseDbError(error) };
  }
}
