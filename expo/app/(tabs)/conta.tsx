import { Link } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { deleteAccount } from "@/lib/api.gen";
import { apiMessage } from "@/lib/errors";
import { readable } from "@/lib/layout";
import { useTabInsets } from "@/lib/screen";
import { signOut, useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

export default function ContaScreen() {
  const { session } = useSession();
  const insets = useTabInsets();
  const colors = useThemeColors();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
      await signOut();
    } catch (cause) {
      setError(apiMessage(cause, "Não foi possível excluir a conta. Nada foi apagado; tente de novo."));
      setDeleting(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: insets.top + space.inset,
        paddingBottom: insets.bottom + space.group,
      }}
    >
      <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px]">
        Conta
      </Text>
      <Text className="pt-item text-[13px] text-muted-foreground">Conectado como</Text>
      <Text className="text-[17px] font-semibold">{session?.user.email ?? ""}</Text>
      <Text className="pt-stack text-[15px] text-muted-foreground">
        O que você registra aqui aparece no STOKMASTER do computador, e o contrário também.
      </Text>

      <View className="gap-item pt-group">
        <Button variant="tinted" onPress={() => void signOut()}>
          Sair
        </Button>
        <Link href="/privacidade" asChild>
          <Pressable accessibilityRole="link" className="min-h-[44px] justify-center active:opacity-70">
            <Text className="text-[17px] text-primary">Privacidade</Text>
          </Pressable>
        </Link>
      </View>

      <View className="gap-item pt-pause">
        {confirming ? (
          <>
            <Text className="text-[15px]">
              Excluir a conta apaga para sempre produtos, vendas, compras, clientes, serviços e pedidos, em todos os aparelhos.
            </Text>
            {error ? (
              <Text accessibilityRole="alert" className="text-[15px] text-destructive">
                {error}
              </Text>
            ) : undefined}
            {deleting ? (
              <ActivityIndicator color={colors.destructive} accessibilityLabel="Excluindo a conta" />
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void remove()}
                  className="min-h-[48px] items-center justify-center rounded-control bg-destructive active:opacity-80"
                >
                  <Text className="font-semibold text-destructive-foreground">Excluir tudo para sempre</Text>
                </Pressable>
                <Button variant="ghost" onPress={() => setConfirming(false)}>
                  Cancelar
                </Button>
              </>
            )}
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirming(true)}
            className="min-h-[44px] justify-center active:opacity-70"
          >
            <Text className="text-[17px] text-destructive">Excluir conta</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
