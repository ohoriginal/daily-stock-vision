import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { View } from "react-native";

import { usePlatformTabsOptions } from "@/components/native";
import { useAccount } from "@/lib/screen";
import { accentTint, tabs } from "@/lib/tabs";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const platformTabs = usePlatformTabsOptions();
  const colors = useThemeColors();
  const scheme = useAppColorScheme();
  const { session, loading } = useAccount();

  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) return <Redirect href="/entrar" />;

  return (
    <NativeTabs {...platformTabs} tintColor={colors.primary} indicatorColor={accentTint[scheme]} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
