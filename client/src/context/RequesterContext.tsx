import React, { createContext, useContext, useState, useEffect } from "react";
import type { RequesterUser } from "../types";
import { fetchRequesters } from "../api";

interface RequesterContextType {
  currentRequester: RequesterUser | null;
  setCurrentRequester: (user: RequesterUser | null) => void;
  requesters: RequesterUser[];
  loading: boolean;
  error: string | null;
  refreshRequesters: () => Promise<void>;
  isSelectorOpen: boolean;
  openSelector: () => void;
  closeSelector: () => void;
}

const STORAGE_KEY = "toktickit_current_requester";

const RequesterContext = createContext<RequesterContextType | undefined>(undefined);

export const RequesterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRequester, setCurrentRequesterState] = useState<RequesterUser | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [requesters, setRequesters] = useState<RequesterUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState<boolean>(false);

  const loadRequesters = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRequesters(true);
      setRequesters(data);

      // If no requester selected or previously selected user is no longer active, select none or prompt
      if (!currentRequester && data.length > 0) {
        // Open selector modal if none selected
        setIsSelectorOpen(true);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unable to load development requesters";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequesters();
  }, []);

  const setCurrentRequester = (user: RequesterUser | null) => {
    setCurrentRequesterState(user);
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const openSelector = () => setIsSelectorOpen(true);
  const closeSelector = () => {
    // Only allow closing if a requester is already selected
    if (currentRequester) {
      setIsSelectorOpen(false);
    }
  };

  return (
    <RequesterContext.Provider
      value={{
        currentRequester,
        setCurrentRequester,
        requesters,
        loading,
        error,
        refreshRequesters: loadRequesters,
        isSelectorOpen,
        openSelector,
        closeSelector,
      }}
    >
      {children}
    </RequesterContext.Provider>
  );
};

export function useRequester(): RequesterContextType {
  const context = useContext(RequesterContext);
  if (!context) {
    throw new Error("useRequester must be used within a RequesterProvider");
  }
  return context;
}
