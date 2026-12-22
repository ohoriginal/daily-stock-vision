import { Redirect } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoogleButton } from "@/components/GoogleButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { readable } from "@/lib/layout";
import { signIn, signUp, useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

export default function EntrarScreen() {
  const { session, loading } = useSession();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (loading) return <View className="flex-1 bg-background" />;
  if (session) return <Redirect href="/" />;

  const google = async () => {
    setBusy(true);
    setMessage(null);
    const result = await lovable.auth.signInWithOAuth("google");
    setBusy(false);
    if (!result.error) return;
    if (result.error instanceof NativeSignInError && result.error.code === "cancelled") return;
    setMessage("Não foi possível entrar com o Google. Tente de novo.");
  };

  const submit = async () => {
    const address = email.trim();
    if (!address || password.length < 6) {
      setMessage("Informe o e-mail e uma senha com pelo menos 6 caracteres.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (mode === "criar") {
        await signUp(address, password);
        setMessage("Conta criada. Se pedirmos confirmação, abra o link enviado ao seu e-mail e depois entre.");
        setMode("entrar");
      } else {
        await signIn(address, password);
      }
    } catch {
      setMessage(
        mode === "criar"
          ? "Não foi possível criar a conta. Confira o e-mail ou entre, se já tiver conta."
          : "E-mail ou senha incorretos, ou e-mail ainda não confirmado.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readable,
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: space.margin,
          paddingTop: insets.top + space.group,
          paddingBottom: insets.bottom + space.group,
          gap: space.item,
        }}
      >
        <Text accessibilityRole="header" className="text-[34px] font-black leading-[41px] text-primary" style={{ letterSpacing: 1 }}>
          STOKMASTER
        </Text>
        <Text className="pb-item text-[17px] leading-[22px] text-muted-foreground">
          Entre com a mesma conta do computador para ver o estoque e vender daqui.
        </Text>

        <GoogleButton onPress={() => void google()} disabled={busy} />

        <Text className="py-stack text-center text-[13px] text-muted-foreground">ou com e-mail</Text>

        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="seu@email.com"
          accessibilityLabel="E-mail"
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Senha"
          accessibilityLabel="Senha"
          secureTextEntry
          textContentType={mode === "criar" ? "newPassword" : "password"}
          autoComplete={mode === "criar" ? "new-password" : "current-password"}
          onSubmitEditing={() => void submit()}
        />
        {message ? (
          <Text accessibilityRole="alert" className="text-[15px]">
            {message}
          </Text>
        ) : undefined}
        {busy ? (
          <View className="min-h-[52px] items-center justify-center rounded-control bg-primary">
            <ActivityIndicator color={colors.primaryForeground} accessibilityLabel="Entrando" />
          </View>
        ) : (
          <Button className="min-h-[52px]" onPress={() => void submit()}>
            {mode === "criar" ? "Criar conta" : "Entrar"}
          </Button>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMode(mode === "criar" ? "entrar" : "criar");
            setMessage(null);
          }}
          className="min-h-[44px] items-center justify-center active:opacity-70"
        >
          <Text className="text-[15px] text-primary">{mode === "criar" ? "Já tenho conta" : "Criar uma conta"}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
