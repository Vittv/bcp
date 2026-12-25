import { registerRootComponent } from "expo";

import App from "./App";

// github pages SPA fallback: 404.html redirects deep links to /?__bcp_path=...
// restore the real path before the app/router reads the URL
if (typeof window !== "undefined") {
  const params = new URLSearchParams(window.location.search);
  const restored = params.get("__bcp_path");
  if (restored) {
    const base = window.location.pathname.replace(/\/+$/, "");
    window.history.replaceState(null, "", base + restored);
  }
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
