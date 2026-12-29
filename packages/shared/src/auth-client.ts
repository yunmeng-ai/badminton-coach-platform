export type AuthUser = {
  id: string;
  phone: string;
  role: UserRole;
  nickname: string | null;
  avatarUrl: string | null;
  status: string;
};

export type UserRole = "student" | "coach" | "admin";

export type StoredAuth = {
  accessToken: string;
  user: AuthUser;
};

export type LoginInput = {
  phone: string;
  code: string;
  role: UserRole;
  nickname?: string;
};

export type LoginResult = StoredAuth;

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

function getLocalStorage() {
  const maybeGlobal = globalThis as typeof globalThis & {
    localStorage?: StorageLike;
  };

  return maybeGlobal.localStorage ?? null;
}

export function getStoredAuth(storageKey: string) {
  const storage = getLocalStorage();

  if (!storage) {
    return null;
  }

  const raw = storage.getItem(storageKey);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as StoredAuth;
  } catch {
    storage.removeItem(storageKey);
    return null;
  }
}

export function saveStoredAuth(storageKey: string, auth: StoredAuth) {
  getLocalStorage()?.setItem(storageKey, JSON.stringify(auth));
}

export function clearStoredAuth(storageKey: string) {
  getLocalStorage()?.removeItem(storageKey);
}

export function createAuthHeaders(token: string, contentType = false) {
  return {
    ...(contentType ? { "Content-Type": "application/json" } : {}),
    Authorization: `Bearer ${token}`
  };
}

export function getBrowserApiBaseUrl(fallbackApiUrl = "http://localhost:4000") {
  if (typeof window === "undefined") {
    return fallbackApiUrl;
  }

  const { protocol, hostname } = window.location;
  const apiProtocol = protocol === "https:" ? "https:" : "http:";

  return `${apiProtocol}//${hostname}:4000`;
}

function buildApiUrl(apiUrl: string, path: string) {
  const base = apiUrl.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (base.endsWith("/api") && normalizedPath.startsWith("/api/")) {
    return `${base}${normalizedPath.slice(4)}`;
  }

  return `${base}${normalizedPath}`;
}

export async function loginWithMockCode(apiUrl: string, input: LoginInput) {
  const response = await fetch(buildApiUrl(apiUrl, "/api/auth/login"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw new Error(`登录失败：${response.status}`);
  }

  return (await response.json()) as LoginResult;
}
