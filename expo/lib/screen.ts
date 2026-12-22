import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useEffect } from "react";

import { resetInventory } from "@/lib/inventory";
import { clearCart } from "@/lib/cart";
import { useSession } from "@/lib/supabase-auth";

/** Top and bottom room a tab screen's scroll content needs: iOS insets it natively, Android and web do not. */
export function useTabInsets(): { top: number; bottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  if (Platform.OS === "ios") return { top: 0, bottom: 0 };
  if (Platform.OS === "web") return { top: insets.top, bottom: clearance };
  return { top: insets.top, bottom: 0 };
}

/** The signed-in account for the tab layouts; another account never sees the previous one's stock or sale. */
export function useAccount() {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  useEffect(() => {
    resetInventory();
    clearCart();
  }, [userId]);
  return { session, loading };
}
