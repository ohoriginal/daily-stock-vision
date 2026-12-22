import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteAccount",
        summary: "Permanently deletes the signed-in account and every record saved under it.",
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ userId }) => {
          // Privileged step, scoped to the verified caller only.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const state = await supabaseAdmin.from("app_state").delete().eq("user_id", userId);
          if (state.error) throw state.error;
          const actions = await supabaseAdmin.from("ai_actions").delete().eq("user_id", userId);
          if (actions.error) throw actions.error;
          const removed = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (removed.error) throw removed.error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
