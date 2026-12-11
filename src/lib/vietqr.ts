import {
  DEFAULT_PAYMENT_SETTINGS,
  normalizeTransferPrefix,
  type PaymentSettings,
} from "@/lib/paymentShared";

export function formatTransferContent(
  orderCode: string,
  transferPrefix = DEFAULT_PAYMENT_SETTINGS.transferPrefix
): string {
  const prefix = normalizeTransferPrefix(transferPrefix || "TRAM");
  return `${prefix} ${orderCode}`.trim();
}

/**
 * VietQR quick generator supporting dynamic Admin payment settings
 */
export function getVietQRUrl({
  amount,
  orderCode,
  paymentSettings,
}: {
  amount: number;
  orderCode: string;
  customerName?: string;
  paymentSettings?: Partial<PaymentSettings>;
}): string {
  const bankId =
    paymentSettings?.bankId?.trim() || DEFAULT_PAYMENT_SETTINGS.bankId;
  const accountNo =
    paymentSettings?.accountNo?.trim() || DEFAULT_PAYMENT_SETTINGS.accountNo;
  const accountName = encodeURIComponent(
    paymentSettings?.accountName?.trim() || DEFAULT_PAYMENT_SETTINGS.accountName
  );
  const template =
    paymentSettings?.qrTemplate || DEFAULT_PAYMENT_SETTINGS.qrTemplate;
  const transferContent = formatTransferContent(
    orderCode,
    paymentSettings?.transferPrefix || DEFAULT_PAYMENT_SETTINGS.transferPrefix
  );
  const description = encodeURIComponent(transferContent);
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));

  return `https://img.vietqr.io/image/${bankId}-${accountNo}-${template}.png?amount=${safeAmount}&addInfo=${description}&accountName=${accountName}`;
}
