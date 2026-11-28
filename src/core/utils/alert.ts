import { Alert, AlertButton, ToastAndroid, Platform } from "react-native";
import { getGlobalAlertHandler, AlertToastType } from "../context/AlertContext";

export function inferAlertType(title: string): AlertToastType {
  const lower = title.toLowerCase();
  if (
    lower.includes("success") ||
    lower.includes("saved") ||
    lower.includes("created") ||
    lower.includes("updated") ||
    lower.includes("switched") ||
    lower.includes("closed") ||
    lower.includes("done")
  ) {
    return "success";
  }
  if (
    lower.includes("error") ||
    lower.includes("fail") ||
    lower.includes("invalid") ||
    lower.includes("denied")
  ) {
    return "error";
  }
  if (
    lower.includes("warn") ||
    lower.includes("validation") ||
    lower.includes("required") ||
    lower.includes("security") ||
    lower.includes("check") ||
    lower.includes("notice") ||
    lower.includes("delete") ||
    lower.includes("close")
  ) {
    return "warning";
  }
  return "info";
}

export function showAlert(
  title: string,
  message: string,
  buttons?: AlertButton[],
) {
  const handler = getGlobalAlertHandler();
  const type = inferAlertType(title);

  const isInteractiveModal =
    buttons &&
    (buttons.length > 1 ||
      buttons.some(
        (b) => b.style === "destructive" || (b.onPress && b.text !== "OK"),
      ));

  if (handler) {
    if (isInteractiveModal) {
      handler.showModal({
        title,
        message,
        type,
        buttons,
      });
      return;
    }

    handler.showToast({
      title,
      message,
      type,
      duration: type === "error" ? 4500 : 3500,
    });

    if (buttons && buttons.length === 1 && buttons[0].onPress) {
      buttons[0].onPress();
    }
    return;
  }

  try {
    const btnList = buttons && buttons.length > 0 ? buttons : [{ text: "OK" }];
    Alert.alert(title, message, btnList, { cancelable: true });
  } catch (e: any) {
    console.warn("Alert.alert fallback caught:", e?.message || e);
    if (Platform.OS === "android") {
      ToastAndroid.show(`${title}: ${message}`, ToastAndroid.LONG);
    }
  }
}
