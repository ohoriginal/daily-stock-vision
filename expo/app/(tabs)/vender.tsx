import * as Crypto from "expo-crypto";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";

import { SegmentedControl, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { registerSale } from "@/lib/api.gen";
import { clearCart, setCartQty, useCart } from "@/lib/cart";
import { apiMessage } from "@/lib/errors";
import { brl } from "@/lib/format";
import { success } from "@/lib/haptics";
import { refreshInventory, useInventory } from "@/lib/inventory";
import { readable } from "@/lib/layout";
import { useTabInsets } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Payment = "pix" | "dinheiro" | "credito" | "debito";

export default function VenderScreen() {
  const { data } = useInventory();
  const cart = useCart();
  const colors = useThemeColors();
  const insets = useTabInsets();
  const [payment, setPayment] = useState<Payment>("pix");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);
  // One id per prepared sale: a repeated tap or a retry confirms the same sale instead of saving it twice.
  const request = useRef<{ key: string; id: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshInventory();
    }, []),
  );

  const lines = useMemo(() => {
    const byId = new Map((data?.products ?? []).map((p) => [p.id, p] as const));
    return [...cart].flatMap(([id, qty]) => {
      const product = byId.get(id);
      return product ? [{ product, qty }] : [];
    });
  }, [cart, data]);
  const total = lines.reduce((sum, line) => sum + line.qty * line.product.price, 0);

  const confirm = async () => {
    if (saving || !lines.length) return;
    const items = lines.map((line) => ({ productId: line.product.id, qty: line.qty }));
    const key = JSON.stringify([items, payment]);
    if (request.current?.key !== key) request.current = { key, id: Crypto.randomUUID() };
    setSaving(true);
    setError(null);
    try {
      const sale = await registerSale({ requestId: request.current.id, items, payment, customerId: null });
      request.current = null;
      clearCart();
      success();
      setDone(sale.total);
      void refreshInventory();
    } catch (cause) {
      setError(apiMessage(cause, "Não foi possível registrar a venda. Nada foi salvo; tente de novo."));
    } finally {
      setSaving(false);
    }
  };

  const padding = {
    ...readable,
    paddingHorizontal: space.margin,
    paddingTop: insets.top + space.inset,
    paddingBottom: insets.bottom + space.group,
  };

  if (done !== null && !lines.length) {
    return (
      <View className="flex-1 bg-background" style={padding}>
        <View className="flex-1 justify-center gap-stack">
          <SymbolView {...symbolProps("checkmark.circle")} size={48} tintColor={colors.primary} />
          <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px]">
            Venda registrada
          </Text>
          <Text className="text-[34px] font-bold leading-[41px]" style={{ fontVariant: ["tabular-nums"] }}>
            {brl(done)}
          </Text>
          <Text className="text-[15px] text-muted-foreground">
            O estoque baixou e os itens entraram na lista de pedidos.
          </Text>
          <View className="mt-group gap-item">
            <Button
              className="min-h-[52px]"
              onPress={() => {
                setDone(null);
                router.navigate("/");
              }}
            >
              Nova venda
            </Button>
            <Button variant="tinted" onPress={() => router.navigate("/pedidos")}>
              Ver pedidos
            </Button>
          </View>
        </View>
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      data={lines}
      keyExtractor={(line) => line.product.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={padding}
      ListHeaderComponent={
        <Text accessibilityRole="header" className="pb-item text-[34px] font-bold leading-[41px]">
          Vender
        </Text>
      }
      ListEmptyComponent={
        <View className="gap-item py-group">
          <Text className="text-[22px] font-bold">Nenhum item na venda</Text>
          <Text className="text-[15px] text-muted-foreground">Toque no + de um produto no Estoque para começar.</Text>
          <Button onPress={() => router.navigate("/")}>Escolher produtos</Button>
        </View>
      }
      ItemSeparatorComponent={Separator}
      renderItem={({ item }) => (
        <View className="flex-row items-center gap-stack py-stack">
          <View className="flex-1">
            <Stepper
              label={item.product.name}
              detail={`${brl(item.product.price)} cada`}
              value={item.qty}
              min={1}
              max={Math.max(1, item.product.stock)}
              onChange={(qty) => setCartQty(item.product.id, qty)}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Tirar ${item.product.name} da venda`}
            onPress={() => setCartQty(item.product.id, 0)}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control active:bg-secondary"
          >
            <SymbolView {...symbolProps("xmark")} size={18} tintColor={colors.mutedForeground} />
          </Pressable>
        </View>
      )}
      ListFooterComponent={
        lines.length ? (
          <View className="gap-item pt-group">
            <Text className="text-[13px] text-muted-foreground">Pagamento</Text>
            <SegmentedControl<Payment>
              options={[
                { label: "Pix", value: "pix" },
                { label: "Dinheiro", value: "dinheiro" },
                { label: "Crédito", value: "credito" },
                { label: "Débito", value: "debito" },
              ]}
              value={payment}
              onChange={setPayment}
            />
            <View className="flex-row items-baseline gap-stack pt-item">
              <Text className="flex-1 text-[17px] text-muted-foreground">Total</Text>
              <Text className="text-[34px] font-bold leading-[41px]" style={{ fontVariant: ["tabular-nums"] }}>
                {brl(total)}
              </Text>
            </View>
            {error ? (
              <Text accessibilityRole="alert" className="text-[15px] text-destructive">
                {error}
              </Text>
            ) : undefined}
            {saving ? (
              <View className="min-h-[52px] items-center justify-center rounded-control bg-primary">
                <ActivityIndicator color={colors.primaryForeground} accessibilityLabel="Registrando a venda" />
              </View>
            ) : (
              <Button className="min-h-[52px]" onPress={() => void confirm()}>
                Registrar venda
              </Button>
            )}
            <Text className="text-[13px] text-muted-foreground">Venda para cliente avulso, com garantia de 90 dias.</Text>
          </View>
        ) : undefined
      }
    />
  );
}

function Separator() {
  return <View className="h-hairline bg-border" />;
}
