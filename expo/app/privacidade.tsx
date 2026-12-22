import { router } from "expo-router";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const sections = [
  ["O que guardamos", "O e-mail da sua conta e os dados que você registra: produtos, vendas, compras, clientes, serviços, promoções e pedidos."],
  ["Para que usamos", "Para mostrar e sincronizar esses dados entre os aparelhos em que você entra com a mesma conta."],
  ["Assistente por voz", "No computador, quando você usa o assistente, sua fala e os dados necessários da conta são processados por um serviço de inteligência artificial para preparar a ação."],
  ["Como apagar", "Em Conta, Excluir conta apaga a conta e todos os registros dela, de forma definitiva."],
] as const;

export default function PrivacidadeScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: insets.top + space.inset,
        paddingBottom: insets.bottom + space.group,
        gap: space.item,
      }}
    >
      <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px]">
        Privacidade
      </Text>
      {sections.map(([title, body]) => (
        <Text key={title} className="text-[17px] leading-[22px]">
          <Text className="font-semibold">{title}. </Text>
          {body}
        </Text>
      ))}
      <Button variant="tinted" className="mt-group" onPress={() => router.back()}>
        Voltar
      </Button>
    </ScrollView>
  );
}
