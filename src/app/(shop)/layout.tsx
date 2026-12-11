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
    <div className="min-h-screen flex flex-col justify-between relative selection:bg-amberBrand selection:text-ink">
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
