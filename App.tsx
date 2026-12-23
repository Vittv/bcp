import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppErrorBoundary } from "./src/components/error/AppErrorBoundary";
import {
  clearErrorPreview,
  ErrorPreviewCrash,
  isErrorPreview,
} from "./src/components/error/errorPreview";
import { Shell } from "./src/components/shell/Shell";
import { EditionProvider } from "./src/context/EditionContext";
import { OfficeSettingsProvider } from "./src/context/OfficeSettingsContext";
import { ThemeProvider } from "./src/context/ThemeContext";
import { TranslationProvider } from "./src/context/TranslationContext";

// the PWA plumbing for the GitHub Pages deployment (manifest link and service
// worker registration) lives statically in public/index.html, which Expo uses
// as the web HTML template. Keeping it out of the bundle lets browsers read the
// manifest at parse time, which Chrome and Firefox require for installability.

const ERROR_PREVIEW =
  typeof window !== "undefined" && isErrorPreview(window.location.search);

if (ERROR_PREVIEW && typeof window !== "undefined") {
  window.history.replaceState(
    null,
    "",
    clearErrorPreview(window.location.href),
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    "Crimson Pro": require("./assets/fonts/crimson-pro-latin-400-normal.woff2"),
    "Crimson Pro SemiBold": require("./assets/fonts/crimson-pro-latin-600-normal.woff2"),
    "Crimson Pro Italic": require("./assets/fonts/crimson-pro-latin-400-italic.woff2"),
    "Playfair Display": require("./assets/fonts/playfair-display-latin-var.woff2"),
    Newsreader: require("./assets/fonts/newsreader-latin-var.woff2"),
    "JetBrains Mono": require("./assets/fonts/jetbrains-mono-500.woff2"),
    Libron: require("./assets/fonts/libron-400-normal.woff2"),
    "Libron Italic": require("./assets/fonts/libron-400-italic.woff2"),
    "Libron Bold": require("./assets/fonts/libron-700-normal.woff2"),
    "EB Garamond": require("./assets/fonts/eb-garamond-latin-400-normal.woff2"),
    "EB Garamond SemiBold": require("./assets/fonts/eb-garamond-latin-600-normal.woff2"),
    "EB Garamond Italic": require("./assets/fonts/eb-garamond-latin-400-italic.woff2"),
    "OSB Serif": require("./assets/fonts/osb-serif-400-normal.woff2"),
    "OSB Serif Bold": require("./assets/fonts/osb-serif-700-normal.woff2"),
    "OSB Serif Italic": require("./assets/fonts/osb-serif-400-italic.woff2"),
    "Manufacturing Consent": require("./assets/fonts/manufacturing-consent-latin-400-normal.woff2"),
  });

  // web paints on system fallbacks; native waits for expo-font registration
  if (Platform.OS !== "web" && !fontsLoaded) return null;

  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <TranslationProvider>
            <EditionProvider>
              <OfficeSettingsProvider>
                {ERROR_PREVIEW ? <ErrorPreviewCrash /> : <Shell />}
                <StatusBar style="dark" />
              </OfficeSettingsProvider>
            </EditionProvider>
          </TranslationProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}
