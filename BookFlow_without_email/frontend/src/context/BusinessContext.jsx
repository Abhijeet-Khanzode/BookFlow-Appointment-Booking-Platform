import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { businessApi } from "../api/resources";
import { useAuth } from "./AuthContext";

const BusinessContext = createContext(null);

export function BusinessProvider({ children }) {
  const { user } = useAuth();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  const loadBusiness = useCallback(async () => {
    if (!user || !["business_owner", "staff"].includes(user.role)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await businessApi.getMine();
      setBusiness(data);
      setNeedsSetup(false);
    } catch (err) {
      if (err.response?.status === 404) {
        setNeedsSetup(true);
        setBusiness(null);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadBusiness();
  }, [loadBusiness]);

  return (
    <BusinessContext.Provider value={{ business, loading, needsSetup, refreshBusiness: loadBusiness }}>
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error("useBusiness must be used within a BusinessProvider");
  return ctx;
}
