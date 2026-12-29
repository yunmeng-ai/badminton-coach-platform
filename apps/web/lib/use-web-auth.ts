"use client";

import { clearStoredAuth, createAuthHeaders, getStoredAuth, type StoredAuth } from "@mengbi/shared";
import { useCallback, useEffect, useMemo, useState } from "react";

export const WEB_AUTH_STORAGE_KEY = "mengbi.web.auth";
export const WEB_AUTH_CHANGED_EVENT = "mengbi.web.auth.changed";

export function useWebAuth() {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const syncAuth = () => setAuth(getStoredAuth(WEB_AUTH_STORAGE_KEY));

    syncAuth();
    setReady(true);

    window.addEventListener("storage", syncAuth);
    window.addEventListener(WEB_AUTH_CHANGED_EVENT, syncAuth);

    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener(WEB_AUTH_CHANGED_EVENT, syncAuth);
    };
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth(WEB_AUTH_STORAGE_KEY);
    setAuth(null);
    window.dispatchEvent(new Event(WEB_AUTH_CHANGED_EVENT));
  }, []);

  const headers = useMemo(() => (auth ? createAuthHeaders(auth.accessToken) : null), [auth]);
  const jsonHeaders = useMemo(() => (auth ? createAuthHeaders(auth.accessToken, true) : null), [auth]);

  return {
    auth,
    ready,
    token: auth?.accessToken ?? "",
    headers,
    jsonHeaders,
    logout
  };
}
