import React from "react";
import AdminProductsClient from "./AdminProductsClient";
import { loadProductsWithAvailability } from "@/lib/productAvailability";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const { products, categories } = await loadProductsWithAvailability({
    onlyAvailable: false,
    adminOrder: true,
  });

  return (
    <AdminProductsClient
      initialProducts={JSON.parse(JSON.stringify(products))}
      categories={JSON.parse(JSON.stringify(categories))}
    />
  );
}
