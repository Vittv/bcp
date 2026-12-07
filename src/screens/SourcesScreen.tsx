import type { CSSProperties } from "react";
import { Text, View } from "react-native";
import { ExternalLink } from "../components/ExternalLink";
import { REPO_URL } from "../components/shell/Sidebar";
import { CHROME_FONT } from "../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
  useThemeVar,
} from "../lib/theme/themedStyles";

export function SourcesScreen() {
  const styles = useThemedStyles(styleDef);
  const v = useThemeVar();
  // ExternalLink writes a real anchor, so its style object is plain CSS
  const web: Record<string, CSSProperties> = {
    link: {
      fontFamily: CHROME_FONT,
      fontWeight: "400",
      fontSize: 15,
      color: v("var(--accent)"),
      marginBottom: 8,
    },
  };
  return (
    <View>
      <View style={styles.section}>
        <Text style={styles.label}>Content sources</Text>
        <Text style={styles.body}>
          Each edition's calendar, psalter and office text has its own
          provenance note in the source repository:
        </Text>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/bcp1979/dol/PROVENANCE.md`}
          style={web.link}
        >
          1979 lectionary tables, adapted from Reuben Lillie's MIT-licensed
          project
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/bcp1979/PROVENANCE.md`}
          style={web.link}
        >
          1979 Book of Common Prayer, public domain
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/bcp1662/PROVENANCE.md`}
          style={web.link}
        >
          1662, public-domain 1669 and 1770 printings
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/bcp1662ie/PROVENANCE.md`}
          style={web.link}
        >
          1662 International Edition, licensed by permission from IVP Academic
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/bcp1962/PROVENANCE.md`}
          style={web.link}
        >
          1962 Anglican Church of Canada, public domain
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/kjv/PROVENANCE.md`}
          style={web.link}
        >
          KJV and KJVA scripture, public domain
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/web/PROVENANCE.md`}
          style={web.link}
        >
          World English Bible, public domain
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/src/lib/content/vendor/lff/PROVENANCE.md`}
          style={web.link}
        >
          Lesser Feasts and Fasts calendar, names and dates only
        </ExternalLink>
        <Text style={styles.body}>
          1662, International Edition (IVP): Daily Office text from The 1662
          Book of Common Prayer: International Edition (IVP Academic, 2021) is
          copyrighted and reproduced by permission for non-commercial use in
          this free app. It is not covered by the MIT license. The appointed
          lessons and psalm cycle are the original 1662 ones.
        </Text>
        <Text style={styles.body}>
          From The 1662 Book of Common Prayer: International Edition (IVP
          Academic, 2021). All rights to new material and updated language
          reserved. Churches and similar ministries are welcome to reproduce
          sections for use in bulletins or other resources for use in worship
          services provided they include a credit line. Please contact
          InterVarsity Press to request permission for all other uses, including
          all commercial uses: permissions@ivpress.com.
        </Text>
        <ExternalLink
          href="https://www.ivpress.com/the-1662-book-of-common-prayer"
          style={web.link}
        >
          The 1662 Book of Common Prayer: International Edition at IVP Academic
        </ExternalLink>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Tools and software</Text>
        <Text style={styles.body}>
          The app is built with Expo, React Native, Tauri, TypeScript and Bun.
          Their licenses are listed in the project's package.json and lockfile.
        </Text>
        <ExternalLink href="https://expo.dev" style={web.link}>
          Expo
        </ExternalLink>
        <ExternalLink href="https://reactnative.dev" style={web.link}>
          React Native
        </ExternalLink>
        <ExternalLink href="https://tauri.app" style={web.link}>
          Tauri
        </ExternalLink>
        <ExternalLink href="https://bun.sh" style={web.link}>
          Bun
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/package.json`}
          style={web.link}
        >
          Full dependency list
        </ExternalLink>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Licenses</Text>
        <Text style={styles.body}>
          The app code is MIT. Liturgical texts are public domain except the
          1662 International Edition text, which is licensed by permission.
          Fonts ship under the SIL Open Font License 1.1.
        </Text>
        <ExternalLink href={`${REPO_URL}/blob/main/LICENSE`} style={web.link}>
          App code license (MIT)
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/assets/fonts/FONTS.md`}
          style={web.link}
        >
          Fonts and their SIL OFL 1.1 notices
        </ExternalLink>
        <ExternalLink
          href={`${REPO_URL}/blob/main/public/licenses/THIRD-PARTY-NOTICES.txt`}
          style={web.link}
        >
          Third-party notices shipped with the app
        </ExternalLink>
      </View>
    </View>
  );
}

const styleDef = defineThemedStyles({
  section: {
    marginBottom: 24,
  },
  label: {
    fontFamily: CHROME_FONT,
    fontSize: 16,
    fontWeight: "600",
    color: "var(--text)",
    marginBottom: 8,
  },
  body: {
    fontFamily: CHROME_FONT,
    fontWeight: "400",
    fontSize: 15,
    color: "var(--text-secondary)",
    lineHeight: 23,
    marginBottom: 8,
  },
});
