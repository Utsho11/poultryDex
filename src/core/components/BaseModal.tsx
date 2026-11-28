import React, { useEffect, useRef } from 'react';
import {
  Modal as RNModal,
  ModalProps,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useModalVisibility } from '../context/ModalContext';

export interface BaseModalProps extends ModalProps {
  visible?: boolean;
}

export const BaseModal: React.FC<BaseModalProps> = ({
  visible = false,
  children,
  statusBarTranslucent = false,
  animationType = 'slide',
  transparent = true,
  ...props
}) => {
  const { setModalVisible } = useModalVisibility();
  const wasVisible = useRef(false);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      wasVisible.current = true;
      setModalVisible(true);
    } else if (!visible && wasVisible.current) {
      wasVisible.current = false;
      setModalVisible(false);
    }

    return () => {
      if (wasVisible.current) {
        wasVisible.current = false;
        setModalVisible(false);
      }
    };
  }, [visible, setModalVisible]);

  return (
    <RNModal
      visible={visible}
      statusBarTranslucent={statusBarTranslucent}
      animationType={animationType}
      transparent={transparent}
      {...props}
    >
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {children}
      </KeyboardAvoidingView>
    </RNModal>
  );
};

const styles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
  },
});
