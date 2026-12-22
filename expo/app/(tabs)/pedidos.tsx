import { useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo } from "react";
import { Pressable, RefreshControl, SectionList, Share, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { removeRestockItem } from "@/lib/api.gen";
import { apiMessage } from "@/lib/errors";
import { patchInventory, refreshInventory, useInventory, type RestockItem } from "@/lib/inventory";
import { readable } from "@/lib/layout";
import { useTabInsets } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

export default function PedidosScreen() {
  const { data, loading, failed } = useInventory();
  const colors = useThemeColors();
  const insets = useTabInsets();
  const toast = useToast();

  useFocusEffect(
    useCallback(() => {
      void refreshInventory();
    }, []),
  );

  const sections = useMemo(() => {
    const groups = new Map<string, RestockItem[]>();
    for (const item of data?.restock ?? []) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
    return [...groups]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([title, items]) => ({ title, data: items.sort((a, b) => a.name.localeCompare(b.name)) }));
  }, [data]);

  const send = async () => {
    const message = [
      "*Lista de pedidos*",
      ...sections.map((s) => `\n*${s.title}*\n${s.data.map((item) => `• ${item.qty}x ${item.name}`).join("\n")}`),
    ].join("\n");
    try {
      await Share.share({ message });
    } catch {
      toast.show({ message: "Não foi possível abrir o compartilhamento" });
    }
  };

  const remove = async (item: RestockItem) => {
    patchInventory((current) => ({ ...current, restock: current.restock.filter((r) => r.id !== item.id) }));
    try {
      await removeRestockItem({ id: item.id });
    } catch (cause) {
      toast.show({ message: apiMessage(cause, `Não foi possível tirar ${item.name} da lista`) });
      void refreshInventory();
    }
  };

  return (
    <SectionList
      className="flex-1 bg-background"
      sections={sections}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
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
      ListHeaderComponent={
        <View className="gap-item">
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px]">
            Pedidos
          </Text>
          {sections.length ? (
            <Button variant="tinted" onPress={() => void send()}>
              Enviar lista por categoria
            </Button>
          ) : undefined}
        </View>
      }
      ListEmptyComponent={
        !data ? (
          failed ? (
            <View className="gap-item py-group">
              <Text className="text-[17px]">Não foi possível carregar os pedidos. Confira a internet e tente de novo.</Text>
              <Button onPress={() => void refreshInventory()}>Tentar de novo</Button>
            </View>
          ) : (
            <View accessibilityLabel="Carregando pedidos" className="gap-inset py-group">
              {[0, 1, 2, 3].map((row) => (
                <View key={row} className="h-[18px] w-4/5 rounded-[6px] bg-muted" />
              ))}
            </View>
          )
        ) : (
          <View className="gap-stack py-group">
            <Text className="text-[22px] font-bold">Nenhum pedido de reposição</Text>
            <Text className="text-[15px] text-muted-foreground">Os produtos vendidos entram aqui sozinhos, por categoria.</Text>
          </View>
        )
      }
      renderSectionHeader={({ section }) => (
        <Text accessibilityRole="header" className="pb-stack pt-group text-[13px] font-semibold text-muted-foreground">
          {section.title}
        </Text>
      )}
      ItemSeparatorComponent={Separator}
      renderItem={({ item }) => (
        <View className="min-h-[52px] flex-row items-center gap-item">
          <Text className="flex-1 text-[17px] leading-[22px]">{item.name}</Text>
          <Text className="text-[17px] font-bold" style={{ fontVariant: ["tabular-nums"] }}>
            {item.qty}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Tirar ${item.name} dos pedidos`}
            onPress={() => void remove(item)}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control active:bg-secondary"
          >
            <SymbolView {...symbolProps("trash")} size={18} tintColor={colors.mutedForeground} />
          </Pressable>
        </View>
      )}
    />
  );
}

function Separator() {
  return <View className="h-hairline bg-border" />;
}
