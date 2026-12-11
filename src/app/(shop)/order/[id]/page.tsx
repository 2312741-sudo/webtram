import React from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadPaymentSettings } from "@/lib/paymentConfig";
import { getVietQRUrl } from "@/lib/vietqr";
import OrderTrackingClient from "./OrderTrackingClient";

export const dynamic = "force-dynamic";

interface OrderPageProps {
  params: { id: string };
}

export default async function OrderDetailPage({ params }: OrderPageProps) {
  let order = null;
  const paymentSettingsPromise = loadPaymentSettings();

  try {
    order = await db.order.findFirst({
      where: {
        OR: [{ id: params.id }, { orderCode: params.id }],
      },
      include: {
        items: true,
      },
    });
  } catch (error) {
    console.warn("Could not query DB on OrderDetailPage:", error);
  }

  if (!order) {
    notFound();
  }

  const paymentSettings = await paymentSettingsPromise;
  const vietQrUrl = getVietQRUrl({
    amount: order.totalPrice,
    orderCode: order.orderCode,
    customerName: order.customerName,
    paymentSettings,
  });

  return (
    <OrderTrackingClient
      order={JSON.parse(JSON.stringify(order))}
      vietQrUrl={vietQrUrl}
      paymentSettings={JSON.parse(JSON.stringify(paymentSettings))}
    />
  );
}
