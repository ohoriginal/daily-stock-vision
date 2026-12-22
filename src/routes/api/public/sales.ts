import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/sales")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "registerSale",
        summary: "Registers a sale: lowers stock and adds the sold items to the restock list, in one step.",
        input: z.object({
          requestId: z.uuid(),
          items: z.array(z.object({ productId: z.string().min(1), qty: z.number().int().min(1).max(100000) })).min(1).max(100),
          payment: z.enum(["dinheiro", "pix", "credito", "debito", "outro"]),
          customerId: z.string().min(1).nullable(),
        }),
        output: z.object({ saleId: z.string(), total: z.number() }),
        handler: async ({ input, supabase, userId }) => {
          const { confirmStockAction } = await import("@/lib/mobile-actions.server");
          const result = await confirmStockAction(supabase, userId, input.requestId, "venda", input.items, input.payment, input.customerId);
          const sale = result["sale"];
          const total = sale && typeof sale === "object" && !Array.isArray(sale) ? Number(sale["total"]) : NaN;
          if (!Number.isFinite(total)) throw new Error("Sale saved without a total");
          return { saleId: input.requestId, total };
        },
      }),
    ),
  },
});
