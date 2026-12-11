import React from "react";
import MenuClient from "./MenuClient";
import { loadProductsWithAvailability } from "@/lib/productAvailability";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const { products, categories } = await loadProductsWithAvailability({
    onlyAvailable: true,
  });

  return (
    <MenuClient
      initialProducts={JSON.parse(JSON.stringify(products))}
      categories={JSON.parse(JSON.stringify(categories))}
    />
  );
}
