import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/restock")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addRestockItem",
        summary: "Adds units of a product to the restock list without changing stock.",
        input: z.object({ requestId: z.uuid(), productId: z.string().min(1), qty: z.number().int().min(1).max(100000) }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { confirmStockAction } = await import("@/lib/mobile-actions.server");
          await confirmStockAction(supabase, userId, input.requestId, "pedido", [{ productId: input.productId, qty: input.qty }], null, null);
          return { ok: true as const };
        },
      }),
    ),
  },
});
