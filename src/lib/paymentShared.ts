export type VietQrTemplate = "compact2" | "compact" | "qr_only" | "print";

export interface BankOption {
  id: string;
  shortName: string;
  name: string;
}

export interface PaymentSettings {
  bankId: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  transferPrefix: string;
  qrTemplate: VietQrTemplate;
  enableVietQR: boolean;
  enableCOD: boolean;
  enableZalo: boolean;
  enableMessenger: boolean;
  paymentNote: string;
}

export const VIETNAM_BANKS: BankOption[] = [
  { id: "MB", shortName: "MB Bank", name: "MB Bank (Ngân hàng Quân Đội)" },
  { id: "VCB", shortName: "Vietcombank", name: "Vietcombank (Ngoại Thương)" },
  { id: "TCB", shortName: "Techcombank", name: "Techcombank (Kỹ Thương)" },
  { id: "BIDV", shortName: "BIDV", name: "BIDV (Đầu tư & Phát triển)" },
  { id: "ACB", shortName: "ACB", name: "ACB (Ngân hàng Á Châu)" },
  { id: "VPB", shortName: "VPBank", name: "VPBank (Việt Nam Thịnh Vượng)" },
  { id: "TPB", shortName: "TPBank", name: "TPBank (Tiên Phong)" },
  { id: "ICB", shortName: "VietinBank", name: "VietinBank (Công Thương)" },
  { id: "STB", shortName: "Sacombank", name: "Sacombank (Sài Gòn Thương Tín)" },
  { id: "VIB", shortName: "VIB", name: "VIB (Ngân hàng Quốc Tế)" },
  { id: "HDB", shortName: "HDBank", name: "HDBank (Phát triển TP.HCM)" },
  { id: "OCB", shortName: "OCB", name: "OCB (Phương Đông)" },
  { id: "MSB", shortName: "MSB", name: "MSB (Hàng Hải)" },
  { id: "SHB", shortName: "SHB", name: "SHB (Sài Gòn - Hà Nội)" },
  { id: "EIB", shortName: "Eximbank", name: "Eximbank (Xuất Nhập Khẩu)" },
  { id: "VBA", shortName: "Agribank", name: "Agribank (Nông nghiệp & PTNT)" },
];

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  bankId: process.env.NEXT_PUBLIC_BANK_ID || "MB",
  bankName: "MB Bank (Ngân hàng Quân Đội)",
  accountNo: process.env.NEXT_PUBLIC_ACCOUNT_NO || "0941668405",
  accountName: process.env.NEXT_PUBLIC_ACCOUNT_NAME || "TRAM CHANH DA LAT",
  transferPrefix: "TRAM",
  qrTemplate: "compact2",
  enableVietQR: true,
  enableCOD: true,
  enableZalo: true,
  enableMessenger: true,
  paymentNote:
    "Vui lòng giữ nguyên nội dung chuyển khoản để Trạm xác nhận đơn nhanh nhất.",
};

export function normalizeAccountName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeTransferPrefix(value: string): string {
  const cleaned = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
  return cleaned || DEFAULT_PAYMENT_SETTINGS.transferPrefix;
}

export function sanitizePaymentSettings(
  raw: Partial<PaymentSettings> | null | undefined
): PaymentSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PAYMENT_SETTINGS };
  }

  const bankIdRaw =
    typeof raw.bankId === "string"
      ? raw.bankId.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")
      : "";
  const bankId = bankIdRaw || DEFAULT_PAYMENT_SETTINGS.bankId;
  const matchedBank = VIETNAM_BANKS.find(
    (b) => b.id.toUpperCase() === bankId.toUpperCase()
  );

  const bankName =
    typeof raw.bankName === "string" && raw.bankName.trim()
      ? raw.bankName.trim()
      : matchedBank?.name || bankId;

  const accountNo =
    typeof raw.accountNo === "string"
      ? raw.accountNo.trim().replace(/\s+/g, "")
      : DEFAULT_PAYMENT_SETTINGS.accountNo;

  const accountName =
    typeof raw.accountName === "string" && raw.accountName.trim()
      ? normalizeAccountName(raw.accountName)
      : DEFAULT_PAYMENT_SETTINGS.accountName;

  const transferPrefix =
    typeof raw.transferPrefix === "string"
      ? normalizeTransferPrefix(raw.transferPrefix)
      : DEFAULT_PAYMENT_SETTINGS.transferPrefix;

  const validTemplates: VietQrTemplate[] = ["compact2", "compact", "qr_only", "print"];
  const qrTemplate = validTemplates.includes(raw.qrTemplate as VietQrTemplate)
    ? (raw.qrTemplate as VietQrTemplate)
    : DEFAULT_PAYMENT_SETTINGS.qrTemplate;

  const enableVietQR =
    typeof raw.enableVietQR === "boolean"
      ? raw.enableVietQR
      : DEFAULT_PAYMENT_SETTINGS.enableVietQR;
  let enableCOD =
    typeof raw.enableCOD === "boolean"
      ? raw.enableCOD
      : DEFAULT_PAYMENT_SETTINGS.enableCOD;
  const enableZalo =
    typeof raw.enableZalo === "boolean"
      ? raw.enableZalo
      : DEFAULT_PAYMENT_SETTINGS.enableZalo;
  const enableMessenger =
    typeof raw.enableMessenger === "boolean"
      ? raw.enableMessenger
      : DEFAULT_PAYMENT_SETTINGS.enableMessenger;

  if (!enableVietQR && !enableCOD && !enableZalo && !enableMessenger) {
    enableCOD = true;
  }

  const paymentNote =
    typeof raw.paymentNote === "string"
      ? raw.paymentNote.trim().slice(0, 240)
      : DEFAULT_PAYMENT_SETTINGS.paymentNote;

  return {
    bankId,
    bankName,
    accountNo: accountNo || DEFAULT_PAYMENT_SETTINGS.accountNo,
    accountName: accountName || DEFAULT_PAYMENT_SETTINGS.accountName,
    transferPrefix,
    qrTemplate,
    enableVietQR,
    enableCOD,
    enableZalo,
    enableMessenger,
    paymentNote,
  };
}
