import React from "react";
import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import CartToast from "@/components/CartToast";
import FloatingSpeedDial from "@/components/FloatingSpeedDial";
import ScrollProgressBar from "@/components/ScrollProgressBar";

const AiChatWidget = dynamic(() => import("@/components/AiChatWidget"), {
  ssr: false,
});

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-x-clip selection:bg-amberBrand selection:text-ink">
      {/* Soft Ethereal 3-Color Atmospheric Mist Backdrop (pure radial gradients for zero mobile blur jank) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden -z-10"
        aria-hidden="true"
      >
        <div
          className="absolute -top-28 -left-24 h-[440px] w-[440px] rounded-full mist-a"
          style={{
            background:
              "radial-gradient(circle, rgba(236, 157, 56, 0.18) 0%, rgba(236, 157, 56, 0.04) 48%, transparent 72%)",
          }}
        />
        <div
          className="absolute top-6 right-[-100px] h-[480px] w-[480px] rounded-full mist-b"
          style={{
            background:
              "radial-gradient(circle, rgba(44, 103, 121, 0.16) 0%, rgba(44, 103, 121, 0.04) 48%, transparent 72%)",
          }}
        />
        <div
          className="absolute top-72 left-1/3 h-[420px] w-[420px] rounded-full mist-a"
          style={{
            background:
              "radial-gradient(circle, rgba(161, 55, 59, 0.12) 0%, rgba(161, 55, 59, 0.03) 48%, transparent 72%)",
            animationDelay: "2.5s",
          }}
        />
      </div>

      <ScrollProgressBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <CartToast />
      <FloatingSpeedDial />
      <AiChatWidget />
    </div>
  );
}
