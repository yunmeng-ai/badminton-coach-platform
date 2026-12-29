"use client";

import { clearStoredAuth, createAuthHeaders, getStoredAuth, type StoredAuth } from "@mengbi/shared";
import { useCallback, useEffect, useMemo, useState } from "react";

export const ADMIN_AUTH_STORAGE_KEY = "mengbi.admin.auth";

export function useAdminAuth() {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAuth(getStoredAuth(ADMIN_AUTH_STORAGE_KEY));
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth(ADMIN_AUTH_STORAGE_KEY);
    setAuth(null);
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
