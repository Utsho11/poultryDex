import { Platform, StatusBar } from "react-native";
import { tokens } from "./tokens";

export const STATUS_BAR_PADDING =
  Platform.OS === "android"
    ? (StatusBar.currentHeight || 28) + 8
    : Platform.OS === "ios"
      ? 48
      : 16;

export const colors = tokens.colors;

export default colors;
