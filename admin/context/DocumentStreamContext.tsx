"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { DocumentStreamContext as DocumentStreamContextValue } from "@/lib/documentStream";

const DocumentStreamCtx = createContext<DocumentStreamContextValue | null>(null);

export function DocumentStreamProvider({
  value,
  children,
}: {
  value: DocumentStreamContextValue;
  children: ReactNode;
}) {
  return <DocumentStreamCtx.Provider value={value}>{children}</DocumentStreamCtx.Provider>;
}

export function useDocumentStreamContext(): DocumentStreamContextValue | null {
  return useContext(DocumentStreamCtx);
}
