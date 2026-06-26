"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";

type VerticalNavContextType = {
  isCollapsed: boolean;
  isHovered: boolean;
  toggleCollapse: () => void;
  setHovered: (hovered: boolean) => void;
  collapsedWidth: number;
  expandedWidth: number;
};

const VerticalNavContext = createContext<VerticalNavContextType | null>(null);

export function VerticalNavProvider({ children }: { children: ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const collapsedWidth = 72;
  const expandedWidth = 280;

  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  const setHovered = useCallback((hovered: boolean) => {
    setIsHovered(hovered);
  }, []);

  return (
    <VerticalNavContext.Provider
      value={{
        isCollapsed,
        isHovered,
        toggleCollapse,
        setHovered,
        collapsedWidth,
        expandedWidth,
      }}
    >
      {children}
    </VerticalNavContext.Provider>
  );
}

export function useVerticalNav() {
  const context = useContext(VerticalNavContext);
  if (!context) {
    throw new Error("useVerticalNav must be used within VerticalNavProvider");
  }
  return context;
}
