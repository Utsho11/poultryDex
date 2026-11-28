import React, { createContext, useContext, useState, useCallback } from 'react';

interface ModalContextType {
  isModalOpen: boolean;
  setModalVisible: (visible: boolean) => void;
}

const ModalContext = createContext<ModalContextType>({
  isModalOpen: false,
  setModalVisible: () => {},
});

export const ModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeCount, setActiveCount] = useState(0);

  const setModalVisible = useCallback((visible: boolean) => {
    setActiveCount((prev) => (visible ? prev + 1 : Math.max(0, prev - 1)));
  }, []);

  return (
    <ModalContext.Provider
      value={{
        isModalOpen: activeCount > 0,
        setModalVisible,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
};

export const useModalVisibility = () => useContext(ModalContext);
