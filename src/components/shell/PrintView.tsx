import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import type { BcpEdition } from "../../context/EditionContext";
import { useTheme } from "../../context/ThemeContext";
import { CHROME_FONT } from "../../lib/fonts";
import {
  MAX_FONT_PX,
  MIN_FONT_PX,
  stepFontSize,
} from "../../lib/typography/sizes";
import { Chevron } from "./Chevron";

const PRINT_SOURCE_LABELS: Record<string, string> = {
  "1979": "The Book of Common Prayer (1979), The Episcopal Church.",
  "1928":
    "The Book of Common Prayer (1928), Protestant Episcopal Church of USA.",
  "1662": "The Book of Common Prayer (1662), Church of England.",
  "1962": "The Book of Common Prayer (1962), Anglican Church of Canada.",
  "1662ie":
    "Taken from The 1662 Book of Common Prayer: International Edition (IVP Academic, 2021). All rights to new material and updated language reserved.",
};

type Props = {
  content: ReactNode;
  edition: BcpEdition;
  lectionaryEdition: BcpEdition;
  printFontPx: number;
  fontScale: number;
  onFontPxChange: (px: number) => void;
  onBack: () => void;
  onPrint: () => void | Promise<void>;
};

export function PrintView({
  content,
  edition,
  lectionaryEdition,
  printFontPx,
  fontScale,
  onFontPxChange,
  onBack,
  onPrint,
}: Props) {
  const { tokens } = useTheme();

  return (
    <View
      nativeID="bcp-print-view"
      dataSet={{ printView: "1" }}
      style={{ flex: 1, backgroundColor: tokens.bg }}
    >
      <View
        nativeID="bcp-print-hide"
        dataSet={{ printHide: "1" }}
        style={{
          paddingHorizontal: 24,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ hovered }) => ({
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: tokens.border,
            backgroundColor: hovered ? tokens.chrome : "transparent",
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          })}
        >
          <Chevron direction="left" size={10} stroke={1.5} />
          <Text
            style={{
              fontFamily: CHROME_FONT,
              fontSize: 14,
              color: tokens.text,
            }}
          >
            Back
          </Text>
        </Pressable>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingVertical: 16,
          }}
        >
          <Text
            nativeID="bcp-print-font-label"
            dataSet={{ printHide: "1" }}
            style={{
              fontFamily: CHROME_FONT,
              fontSize: 12,
              color: tokens.textSecondary,
              minWidth: 36,
              textAlign: "center",
            }}
          >
            {printFontPx}px
          </Text>
          <Pressable
            onPress={() => onFontPxChange(stepFontSize(printFontPx, -1))}
            disabled={printFontPx <= MIN_FONT_PX}
            accessibilityRole="button"
            accessibilityLabel="Decrease text size"
            style={({ hovered }) => ({
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: tokens.border,
              backgroundColor:
                hovered && printFontPx > MIN_FONT_PX
                  ? tokens.chrome
                  : "transparent",
              opacity: printFontPx <= MIN_FONT_PX ? 0.45 : 1,
            })}
          >
            <Text
              style={{
                fontFamily: CHROME_FONT,
                fontSize: 14,
                color: tokens.text,
              }}
            >
              A−
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onFontPxChange(stepFontSize(printFontPx, 1))}
            disabled={printFontPx >= MAX_FONT_PX}
            accessibilityRole="button"
            accessibilityLabel="Increase text size"
            style={({ hovered }) => ({
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: tokens.border,
              backgroundColor:
                hovered && printFontPx < MAX_FONT_PX
                  ? tokens.chrome
                  : "transparent",
              opacity: printFontPx >= MAX_FONT_PX ? 0.45 : 1,
            })}
          >
            <Text
              style={{
                fontFamily: CHROME_FONT,
                fontSize: 14,
                color: tokens.text,
              }}
            >
              A+
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void onPrint();
            }}
            accessibilityRole="button"
            accessibilityLabel="Print"
            style={({ hovered }) => ({
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: tokens.border,
              backgroundColor: hovered ? tokens.chrome : "transparent",
            })}
          >
            <Text
              style={{
                fontFamily: CHROME_FONT,
                fontSize: 14,
                color: tokens.text,
              }}
            >
              Print
            </Text>
          </Pressable>
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
        <View
          nativeID="bcp-print-content"
          dataSet={{ printContent: "1" }}
          style={
            // SAFETY: zoom is a web-only CSS property supported by RN web but absent from RN style types.
            (fontScale !== 1
              ? {
                  maxWidth: 736,
                  width: "100%",
                  alignSelf: "center",
                  paddingHorizontal: 24,
                  paddingBottom: 48,
                  zoom: String(fontScale),
                }
              : {
                  maxWidth: 736,
                  width: "100%",
                  alignSelf: "center",
                  paddingHorizontal: 24,
                  paddingBottom: 48,
                }) as import("react-native").ViewStyle
          }
        >
          {content}
          <View
            nativeID="bcp-print-attribution"
            style={{
              marginTop: 32,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: tokens.border,
            }}
          >
            <Text
              style={{
                fontFamily: CHROME_FONT,
                fontSize: 11,
                lineHeight: 16,
                color: tokens.textSecondary,
              }}
            >
              Office: {PRINT_SOURCE_LABELS[edition] ?? edition}
            </Text>
            {lectionaryEdition !== edition ? (
              <Text
                style={{
                  fontFamily: CHROME_FONT,
                  fontSize: 11,
                  lineHeight: 16,
                  color: tokens.textSecondary,
                  marginTop: 4,
                }}
              >
                Lectionary:{" "}
                {PRINT_SOURCE_LABELS[lectionaryEdition] ?? lectionaryEdition}
              </Text>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
