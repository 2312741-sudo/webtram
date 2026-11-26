import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trạm Đà Lạt — Trà Chanh Tươi, Sữa Đậu Nành & Bánh Lăn Nướng",
  description:
    "Trà Olong trái cây tự nhiên, sữa đậu nành hạt hữu cơ & bánh lăn nướng hảo hạng mỗi tối 19:00 - 24:00 tại Đà Lạt.",
  icons: {
    icon: "/favicon.ico",
    apple: "/logo.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#F6F0E4",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" data-type="place">
      <body className="antialiased selection:bg-amberBrand selection:text-ink">
        {children}
      </body>
    </html>
  );
}
