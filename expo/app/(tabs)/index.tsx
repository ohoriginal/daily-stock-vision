import { useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { setCartQty, useCart } from "@/lib/cart";
import { brl, sameLocalDay } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { refreshInventory, useInventory, type Product } from "@/lib/inventory";
import { readable } from "@/lib/layout";
import { useTabInsets } from "@/lib/screen";
import { levelColors, levelNames, needsRestock, stockLevel, stockShare } from "@/lib/stock";
import { symbolProps } from "@/lib/symbols";
import { space, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Filter = "todos" | "repor";

export default function EstoqueScreen() {
  const { data, loading, failed } = useInventory();
  const cart = useCart();
  const toast = useToast();
  const colors = useThemeColors();
  const scheme = useAppColorScheme();
  const insets = useTabInsets();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("todos");

  useFocusEffect(
    useCallback(() => {
      void refreshInventory();
    }, []),
  );

  const products = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return (data?.products ?? [])
      .filter((p) => (filter === "repor" ? needsRestock(p) : true))
      .filter((p) => !q || p.name.toLocaleLowerCase().includes(q) || p.category.toLocaleLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data, query, filter]);

  const today = useMemo(() => {
    const now = new Date();
    const sales = (data?.recentSales ?? []).filter((sale) => sameLocalDay(sale.date, now));
    return { total: sales.reduce((sum, sale) => sum + sale.total, 0), count: sales.length };
  }, [data]);

  const addToSale = (product: Product) => {
    const current = cart.get(product.id) ?? 0;
    if (current >= product.stock) {
      toast.show({ message: `Só há ${product.stock} de ${product.name} em estoque` });
      return;
    }
    tick();
    setCartQty(product.id, current + 1);
    toast.show({
      message: `${product.name} na venda (${current + 1})`,
      action: { label: "Desfazer", onPress: () => setCartQty(product.id, current) },
    });
  };

  const header = (
    <View className="gap-item pb-item">
      <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px]">
        Estoque
      </Text>
      {data ? (
        <View className="flex-row items-baseline gap-stack">
          <Text className="text-[22px] font-bold leading-[28px]" style={{ fontVariant: ["tabular-nums"] }}>
            {brl(today.total)}
          </Text>
          <Text className="flex-1 text-[15px] text-muted-foreground">
            {today.count === 1 ? "hoje, em 1 venda" : `hoje, em ${today.count} vendas`}
          </Text>
        </View>
      ) : undefined}
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar produto ou categoria"
        accessibilityLabel="Buscar produto ou categoria"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      <SegmentedControl<Filter>
        options={[
          { label: "Todos", value: "todos" },
          { label: "Para repor", value: "repor" },
        ]}
        value={filter}
        onChange={setFilter}
      />
    </View>
  );

  const empty = !data ? (
    failed ? (
      <View className="gap-item py-group">
        <Text className="text-[17px]">Não foi possível carregar o estoque. Confira a internet e tente de novo.</Text>
        <Button onPress={() => void refreshInventory()}>Tentar de novo</Button>
      </View>
    ) : (
      <View accessibilityLabel="Carregando estoque" className="gap-inset py-item">
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <View key={row} className="gap-stack">
            <View className="h-[18px] w-3/5 rounded-[6px] bg-muted" />
            <View className="h-[6px] rounded-[3px] bg-muted" />
          </View>
        ))}
      </View>
    )
  ) : data.products.length === 0 ? (
    <View className="gap-stack py-group">
      <Text className="text-[22px] font-bold">Nenhum produto cadastrado</Text>
      <Text className="text-[15px] text-muted-foreground">
        Cadastre os produtos no STOKMASTER do computador. Eles aparecem aqui em seguida.
      </Text>
    </View>
  ) : (
    <Text className="py-group text-[17px] text-muted-foreground">
      {filter === "repor" && !query.trim() ? "Nada para repor agora." : "Nenhum produto encontrado."}
    </Text>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={products}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: insets.top + space.inset,
          paddingBottom: insets.bottom + space.group,
        }}
        refreshControl={
          <RefreshControl refreshing={loading && !!data} onRefresh={() => void refreshInventory()} tintColor={colors.primary} />
        }
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={Separator}
        renderItem={({ item }) => {
          const level = stockLevel(item);
          const color = levelColors[level][scheme];
          const inSale = cart.get(item.id) ?? 0;
          const soldOut = item.stock <= 0;
          return (
            <View className="min-h-[64px] flex-row items-center gap-item py-item">
              <View
                className="flex-1 gap-stack"
                accessible
                accessibilityLabel={`${item.name}, ${item.stock} em estoque, ${levelNames[level]}, ${brl(item.price)}`}
              >
                <View className="flex-row items-baseline gap-stack">
                  <Text className="flex-1 text-[17px] font-semibold leading-[22px]">{item.name}</Text>
                  <Text className="text-[22px] font-bold leading-[28px]" style={{ color, fontVariant: ["tabular-nums"] }}>
                    {item.stock}
                  </Text>
                </View>
                <View className="h-[6px] overflow-hidden rounded-[3px] bg-muted">
                  <View style={{ width: `${stockShare(item) * 100}%`, height: 6, borderRadius: 3, backgroundColor: color }} />
                </View>
                <View className="flex-row gap-stack">
                  <Text className="flex-1 text-[13px] text-muted-foreground">{item.category || "Sem categoria"}</Text>
                  <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                    {brl(item.price)}
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={soldOut ? `${item.name} esgotado` : `Pôr ${item.name} na venda`}
                disabled={soldOut}
                onPress={() => addToSale(item)}
                className="min-h-[48px] min-w-[48px] items-center justify-center rounded-control bg-primary/15 active:bg-primary/25"
                style={{ opacity: soldOut ? 0.35 : 1 }}
              >
                {inSale > 0 ? (
                  <Text className="text-[17px] font-bold text-primary" style={{ fontVariant: ["tabular-nums"] }}>
                    {inSale}
                  </Text>
                ) : (
                  <SymbolView {...symbolProps("plus")} size={22} tintColor={colors.primary} />
                )}
              </Pressable>
            </View>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

function Separator() {
  return <View className="h-hairline bg-border" />;
}
