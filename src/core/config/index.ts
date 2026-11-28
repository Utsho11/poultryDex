import Constants from "expo-constants";

export const debuggerHost = Constants.expoConfig?.hostUri;

const rawBaseUrl =
  process.env.EXPO_PUBLIC_API_URL || "https://poultrydex.vercel.app/api";

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export default {
  API_BASE_URL,
  debuggerHost,
};
