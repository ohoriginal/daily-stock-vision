import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Inventory } from "@/lib/api-schemas/inventory";
import { toCustomers, toProducts, toRecentSales, toRestock } from "@/lib/mobile-store";

export const Route = createFileRoute("/api/public/inventory")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getInventory",
        summary: "Products, customers, restock list and the last week's sales of the signed-in account.",
        output: Inventory,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("app_state")
            .select("key, value")
            .eq("user_id", userId)
            .in("key", ["products", "customers", "restock", "sales"]);
          if (error) throw error;
          const value = (key: string) => data.find((row) => row.key === key)?.value;
          return {
            products: toProducts(value("products")).map(({ cost: _cost, ...product }) => product),
            customers: toCustomers(value("customers")),
            restock: toRestock(value("restock")),
            recentSales: toRecentSales(value("sales"), new Date()),
          };
        },
      }),
    ),
  },
});
