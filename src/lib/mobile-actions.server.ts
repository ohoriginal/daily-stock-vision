import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Json } from "@/integrations/supabase/types";
import { apiError } from "@/lib/api-route";
import { resolveIntent, type Intent } from "@/lib/assistant";
import { toCustomers, toProducts } from "@/lib/mobile-store";

type Client = SupabaseClient<Database>;

/**
 * Registers a sale or a restock request from the phone through the same checked, atomic confirmation the
 * assistant uses. `requestId` makes a repeated tap return the first result instead of saving twice.
 */
export async function confirmStockAction(
  supabase: Client,
  userId: string,
  requestId: string,
  action: "venda" | "pedido",
  items: { productId: string; qty: number }[],
  payment: Intent["payment"],
  customerId: string | null,
): Promise<Record<string, Json | undefined>> {
  const { data: rows, error } = await supabase
    .from("app_state")
    .select("key, value")
    .eq("user_id", userId)
    .in("key", ["products", "customers"]);
  if (error) throw error;
  const products = toProducts(rows?.find((r) => r.key === "products")?.value);
  const customers = toCustomers(rows?.find((r) => r.key === "customers")?.value);
  const intent: Intent = {
    action, message: "", items, customerId, payment,
    name: null, phone: null, work: null, customerName: null, deadline: null, price: null, technician: null, notes: null,
  };
  let proposal;
  try {
    proposal = resolveIntent(intent, products, customers).proposal;
  } catch (cause) {
    throw apiError(422, cause instanceof Error ? cause.message : "Não foi possível preparar o registro.");
  }
  if (!proposal) throw apiError(422, "Informe o produto e a quantidade.");
  const { error: saveError } = await supabase
    .from("ai_actions")
    .insert({ id: requestId, user_id: userId, proposal: { ...proposal, source: "celular" } });
  // 23505: this request was already prepared by an earlier tap; confirming it again returns the first result.
  if (saveError && saveError.code !== "23505") throw saveError;
  const { data: result, error: confirmError } = await supabase.rpc("confirm_ai_action", { action_id: requestId });
  if (confirmError) {
    if (confirmError.code === "P0001") throw apiError(409, confirmError.message);
    throw confirmError;
  }
  if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("Unexpected confirmation result");
  return result;
}
