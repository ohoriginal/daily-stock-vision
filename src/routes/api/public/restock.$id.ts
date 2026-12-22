import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/restock/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "removeRestockItem",
        summary: "Removes one line from the restock list.",
        input: z.object({ id: z.string().min(1) }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("app_state")
            .select("value, updated_at")
            .eq("user_id", userId)
            .eq("key", "restock")
            .maybeSingle();
          if (error) throw error;
          const current = Array.isArray(data?.value) ? data.value : [];
          const next = current.filter(
            (item) => !(item && typeof item === "object" && !Array.isArray(item) && item["id"] === input.id),
          );
          if (!data || next.length === current.length) throw apiError(404, "Item não encontrado na lista de pedidos.");
          // Only writes when nobody changed the list since it was read, so a sale saved meanwhile is never lost.
          const { data: saved, error: saveError } = await supabase
            .from("app_state")
            .update({ value: next, updated_at: new Date().toISOString() })
            .eq("user_id", userId)
            .eq("key", "restock")
            .eq("updated_at", data.updated_at)
            .select("key");
          if (saveError) throw saveError;
          if (!saved.length) throw apiError(409, "A lista mudou em outro aparelho. Atualize e tente de novo.");
          return { ok: true as const };
        },
      }),
    ),
  },
});
