import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppErrorBoundary } from "../src/components/error/AppErrorBoundary";
import { EditionProvider } from "../src/context/EditionContext";
import { OfficeSettingsProvider } from "../src/context/OfficeSettingsContext";
import { ThemeProvider } from "../src/context/ThemeContext";
import { TranslationProvider } from "../src/context/TranslationContext";

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <TranslationProvider>
            <EditionProvider>
              <OfficeSettingsProvider>
                <Stack screenOptions={{ headerShown: false }} />
              </OfficeSettingsProvider>
            </EditionProvider>
          </TranslationProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}
