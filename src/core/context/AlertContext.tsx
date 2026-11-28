import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
} from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  AlertButton,
} from "react-native";
import { BaseModal } from "../components/BaseModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  Trash2,
} from "lucide-react-native";
import { colors } from "../theme";

export type AlertToastType = "success" | "error" | "warning" | "info";

export interface ToastOptions {
  type?: AlertToastType;
  title?: string;
  message: string;
  duration?: number;
}

export interface ModalAlertOptions {
  type?: AlertToastType;
  title: string;
  message: string;
  buttons?: AlertButton[];
  cancelable?: boolean;
}

interface AlertContextValue {
  showToast: (options: ToastOptions) => void;
  showModal: (options: ModalAlertOptions) => void;
  hideToast: () => void;
  hideModal: () => void;
  toast: {
    success: (message: string, title?: string) => void;
    error: (message: string, title?: string) => void;
    warning: (message: string, title?: string) => void;
    info: (message: string, title?: string) => void;
  };
}

const AlertContext = createContext<AlertContextValue | null>(null);

let globalAlertHandler: {
  showToast: (options: ToastOptions) => void;
  showModal: (options: ModalAlertOptions) => void;
} | null = null;

export function registerGlobalAlertHandler(handler: typeof globalAlertHandler) {
  globalAlertHandler = handler;
}

export function getGlobalAlertHandler() {
  return globalAlertHandler;
}

const TYPE_THEMES: Record<
  AlertToastType,
  {
    accent: string;
    border: string;
    bgSubtle: string;
    icon: React.FC<{ size: number; color: string }>;
    defaultTitle: string;
  }
> = {
  success: {
    accent: "#059669",
    border: "rgba(16, 185, 129, 0.3)",
    bgSubtle: "#ECFDF5",
    icon: CheckCircle2,
    defaultTitle: "Success",
  },
  error: {
    accent: "#DC2626",
    border: "rgba(239, 68, 68, 0.3)",
    bgSubtle: "#FEF2F2",
    icon: AlertCircle,
    defaultTitle: "Error",
  },
  warning: {
    accent: "#D97706",
    border: "rgba(245, 158, 11, 0.3)",
    bgSubtle: "#FFFBEB",
    icon: AlertTriangle,
    defaultTitle: "Notice",
  },
  info: {
    accent: "#0284C7",
    border: "rgba(14, 165, 233, 0.3)",
    bgSubtle: "#F0F9FF",
    icon: Info,
    defaultTitle: "Information",
  },
};

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const insets = useSafeAreaInsets();

  // Toast State
  const [activeToast, setActiveToast] = useState<
    (ToastOptions & { id: number; resolvedType: AlertToastType }) | null
  >(null);

  // Toast Animations
  const toastSlide = useRef(new Animated.Value(-120)).current;
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastProgress = useRef(new Animated.Value(1)).current;
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modal State
  const [activeModal, setActiveModal] = useState<
    (ModalAlertOptions & { resolvedType: AlertToastType }) | null
  >(null);
  const modalScale = useRef(new Animated.Value(0.9)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;

  // Dismiss Toast
  const hideToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(toastSlide, {
        toValue: -120,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveToast(null);
    });
  }, [toastSlide, toastOpacity]);

  // Show Toast
  const showToast = useCallback(
    (options: ToastOptions) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }

      const resolvedType: AlertToastType = options.type || "info";
      const duration = options.duration ?? 3600;

      setActiveToast({
        ...options,
        id: Date.now(),
        resolvedType,
      });

      toastSlide.setValue(-120);
      toastOpacity.setValue(0);
      toastProgress.setValue(1);

      Animated.parallel([
        Animated.spring(toastSlide, {
          toValue: 0,
          tension: 70,
          friction: 9,
          useNativeDriver: true,
        }),
        Animated.timing(toastOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      Animated.timing(toastProgress, {
        toValue: 0,
        duration,
        useNativeDriver: false,
      }).start();

      toastTimerRef.current = setTimeout(() => {
        hideToast();
      }, duration);
    },
    [toastSlide, toastOpacity, toastProgress, hideToast],
  );

  // Dismiss Modal
  const hideModal = useCallback(() => {
    Animated.parallel([
      Animated.timing(modalScale, {
        toValue: 0.9,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveModal(null);
    });
  }, [modalScale, modalOpacity]);

  // Show Modal
  const showModal = useCallback(
    (options: ModalAlertOptions) => {
      const resolvedType: AlertToastType = options.type || "info";
      setActiveModal({
        ...options,
        resolvedType,
      });

      modalScale.setValue(0.9);
      modalOpacity.setValue(0);

      Animated.parallel([
        Animated.spring(modalScale, {
          toValue: 1,
          tension: 65,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [modalScale, modalOpacity],
  );

  // Register Global Alert Handler for config.ts showAlert
  useEffect(() => {
    registerGlobalAlertHandler({
      showToast,
      showModal,
    });
    return () => {
      registerGlobalAlertHandler(null);
    };
  }, [showToast, showModal]);

  const toastHelpers = {
    success: (message: string, title?: string) =>
      showToast({ type: "success", title, message }),
    error: (message: string, title?: string) =>
      showToast({ type: "error", title, message }),
    warning: (message: string, title?: string) =>
      showToast({ type: "warning", title, message }),
    info: (message: string, title?: string) =>
      showToast({ type: "info", title, message }),
  };

  const currentTheme = activeToast
    ? TYPE_THEMES[activeToast.resolvedType]
    : TYPE_THEMES.info;
  const ToastIcon = currentTheme.icon;

  const currentModalTheme = activeModal
    ? TYPE_THEMES[activeModal.resolvedType]
    : TYPE_THEMES.info;
  const ModalIcon =
    activeModal?.buttons?.some((b) => b.style === "destructive")
      ? Trash2
      : currentModalTheme.icon;

  return (
    <AlertContext.Provider
      value={{
        showToast,
        showModal,
        hideToast,
        hideModal,
        toast: toastHelpers,
      }}
    >
      {children}

      {/* Modern Top Floating Toast */}
      {activeToast && (
        <Animated.View
          style={[
            s.toastContainer,
            {
              top: Math.max(insets.top, 16) + (Platform.OS === "android" ? 10 : 6),
              transform: [{ translateY: toastSlide }],
              opacity: toastOpacity,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={hideToast}
            style={[s.toastCard, { borderColor: currentTheme.border }]}
          >
            {/* Left Type Icon Badge */}
            <View
              style={[
                s.iconBadge,
                { backgroundColor: currentTheme.bgSubtle },
              ]}
            >
              <ToastIcon size={20} color={currentTheme.accent} />
            </View>

            {/* Text Content */}
            <View style={s.textWrapper}>
              <Text style={s.toastTitle} numberOfLines={1}>
                {activeToast.title || currentTheme.defaultTitle}
              </Text>
              <Text style={s.toastMessage} numberOfLines={3}>
                {activeToast.message}
              </Text>
            </View>

            {/* Close Button */}
            <TouchableOpacity
              onPress={hideToast}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={s.toastCloseBtn}
            >
              <X size={16} color="#94A3B8" />
            </TouchableOpacity>

            {/* Animated Bottom Progress Bar */}
            <View style={s.progressBarTrack}>
              <Animated.View
                style={[
                  s.progressBarFill,
                  {
                    backgroundColor: currentTheme.accent,
                    width: toastProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0%", "100%"],
                    }),
                  },
                ]}
              />
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Modern Confirmation / Action Modal */}
      {activeModal && (
        <BaseModal
          visible
          transparent
          animationType="none"
          onRequestClose={() => {
            if (activeModal.cancelable !== false) hideModal();
          }}
        >
          <Animated.View style={[s.modalOverlay, { opacity: modalOpacity }]}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => {
                if (activeModal.cancelable !== false) hideModal();
              }}
            />
            <Animated.View
              style={[
                s.modalCard,
                {
                  transform: [{ scale: modalScale }],
                },
              ]}
            >
              {/* Top Hero Icon Badge */}
              <View
                style={[
                  s.modalHeroBadge,
                  {
                    backgroundColor:
                      activeModal.buttons?.some((b) => b.style === "destructive")
                        ? "#FEF2F2"
                        : currentModalTheme.bgSubtle,
                  },
                ]}
              >
                <ModalIcon
                  size={30}
                  color={
                    activeModal.buttons?.some((b) => b.style === "destructive")
                      ? "#E11D48"
                      : currentModalTheme.accent
                  }
                />
              </View>

              {/* Title & Message */}
              <Text style={s.modalTitle}>{activeModal.title}</Text>
              <Text style={s.modalMessage}>{activeModal.message}</Text>

              {/* Buttons Row / Column */}
              <View style={s.modalButtonsRow}>
                {(!activeModal.buttons || activeModal.buttons.length === 0) && (
                  <TouchableOpacity
                    style={[s.modalBtn, s.modalBtnPrimary]}
                    onPress={hideModal}
                    activeOpacity={0.8}
                  >
                    <Text style={s.modalBtnPrimaryText}>OK</Text>
                  </TouchableOpacity>
                )}

                {activeModal.buttons &&
                  activeModal.buttons.map((btn, idx) => {
                    const isCancel = btn.style === "cancel";
                    const isDestructive = btn.style === "destructive";

                    const handlePress = () => {
                      hideModal();
                      if (btn.onPress) btn.onPress();
                    };

                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          s.modalBtn,
                          isCancel && s.modalBtnCancel,
                          isDestructive && s.modalBtnDestructive,
                          !isCancel && !isDestructive && s.modalBtnPrimary,
                        ]}
                        onPress={handlePress}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            s.modalBtnText,
                            isCancel && s.modalBtnCancelText,
                            isDestructive && s.modalBtnDestructiveText,
                            !isCancel && !isDestructive && s.modalBtnPrimaryText,
                          ]}
                        >
                          {btn.text}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>
            </Animated.View>
          </Animated.View>
        </BaseModal>
      )}
    </AlertContext.Provider>
  );
};

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error("useAlert must be used within an AlertProvider");
  }
  return context;
};

const { width } = Dimensions.get("window");

const s = StyleSheet.create({
  // Toast Styles
  toastContainer: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 999999,
    alignItems: "center",
  },
  toastCard: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  textWrapper: {
    flex: 1,
    paddingRight: 6,
  },
  toastTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.2,
  },
  toastMessage: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#475569",
    marginTop: 2,
    lineHeight: 17,
  },
  toastCloseBtn: {
    padding: 6,
    marginLeft: 4,
  },
  progressBarTrack: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: "rgba(0, 0, 0, 0.04)",
  },
  progressBarFill: {
    height: "100%",
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 16,
  },
  modalHeroBadge: {
    width: 64,
    height: 64,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  modalMessage: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748B",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 21,
    paddingHorizontal: 8,
  },
  modalButtonsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
    width: "100%",
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  modalBtnPrimary: {
    backgroundColor: colors.brand,
  },
  modalBtnPrimaryText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  modalBtnCancel: {
    backgroundColor: "#F1F5F9",
  },
  modalBtnCancelText: {
    color: "#475569",
    fontWeight: "700",
  },
  modalBtnDestructive: {
    backgroundColor: "#E11D48",
  },
  modalBtnDestructiveText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
});
