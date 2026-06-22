/**
 * Uno Circle CRM — Auth-Aware API Utility
 * Handles JWT token management, auto-refresh, and authenticated requests.
 */

export const API_BASE = "http://localhost:8000";

// ─── Token Storage ───────────────────────────────────────────────────────────

const TOKEN_KEYS = {
  access: "studiouno_access_token",
  refresh: "studiouno_refresh_token",
  isStaff: "studiouno_is_staff",
  userName: "studiouno_user_name",
  teamRole: "studiouno_team_role",
} as const;

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEYS.access);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEYS.refresh);
}

export function setTokens(
  access: string,
  refresh: string,
  isStaff?: boolean,
  userName?: string,
  teamRole?: string
): void {
  localStorage.setItem(TOKEN_KEYS.access, access);
  localStorage.setItem(TOKEN_KEYS.refresh, refresh);
  if (isStaff !== undefined) {
    localStorage.setItem(TOKEN_KEYS.isStaff, isStaff ? "true" : "false");
  }
  if (userName) {
    localStorage.setItem(TOKEN_KEYS.userName, userName);
  }
  if (teamRole !== undefined) {
    localStorage.setItem(TOKEN_KEYS.teamRole, teamRole);
  }
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEYS.access);
  localStorage.removeItem(TOKEN_KEYS.refresh);
  localStorage.removeItem(TOKEN_KEYS.isStaff);
  localStorage.removeItem(TOKEN_KEYS.userName);
  localStorage.removeItem(TOKEN_KEYS.teamRole);
}

export function isStaffUser(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(TOKEN_KEYS.isStaff) === "true";
}

export function getUserName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEYS.userName) || "";
}

// ─── Team Role ───────────────────────────────────────────────────────────────

export type TeamRole = "MANAGER" | "SALES" | "DESIGN_CONSULTANT" | "";

export function getTeamRole(): TeamRole {
  if (typeof window === "undefined") return "";
  return (localStorage.getItem(TOKEN_KEYS.teamRole) || "") as TeamRole;
}

export function isManager(): boolean {
  return getTeamRole() === "MANAGER";
}

export function isSales(): boolean {
  return getTeamRole() === "SALES";
}

export function isDesignConsultant(): boolean {
  return getTeamRole() === "DESIGN_CONSULTANT";
}

export function canAccessTeamTab(): boolean {
  return getTeamRole() === "MANAGER";
}

export function canAccessAnalytics(): boolean {
  return getTeamRole() === "MANAGER";
}

export function canCreateLeads(): boolean {
  const role = getTeamRole();
  return role === "MANAGER" || role === "SALES";
}

// ─── Token Introspection ─────────────────────────────────────────────────────

function parseJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1];
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = parseJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return true;
  // Consider expired 30 seconds early to avoid edge cases
  return Date.now() >= (payload.exp - 30) * 1000;
}

export function isAuthenticated(): boolean {
  const token = getAccessToken();
  if (!token) return false;
  return !isTokenExpired(token);
}

// ─── Token Refresh ───────────────────────────────────────────────────────────

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  // Deduplicate concurrent refresh attempts
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh = getRefreshToken();
    if (!refresh) return false;

    try {
      const res = await fetch(`${API_BASE}/api/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });

      if (!res.ok) {
        clearTokens();
        return false;
      }

      const data = await res.json();
      setTokens(data.access, data.refresh || refresh);
      return true;
    } catch {
      clearTokens();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ─── Auth-Aware Fetch ────────────────────────────────────────────────────────

export async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  let token = getAccessToken();

  // Auto-refresh if token is expired
  if (token && isTokenExpired(token)) {
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      // Redirect to login
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      throw new Error("Session expired. Please log in again.");
    }
    token = getAccessToken();
  }

  if (!token) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error("Not authenticated.");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, { ...options, headers });

  // If we get 401, try one refresh and retry
  if (res.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const newToken = getAccessToken();
      headers.set("Authorization", `Bearer ${newToken}`);
      return fetch(url, { ...options, headers });
    } else {
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      throw new Error("Session expired. Please log in again.");
    }
  }

  return res;
}

// ─── Convenience Methods ─────────────────────────────────────────────────────

export async function apiGet(path: string): Promise<Response> {
  return fetchWithAuth(`${API_BASE}${path}`);
}

export async function apiPost(
  path: string,
  body?: unknown
): Promise<Response> {
  return fetchWithAuth(`${API_BASE}${path}`, {
    method: "POST",
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function apiPatch(
  path: string,
  body: unknown
): Promise<Response> {
  return fetchWithAuth(`${API_BASE}${path}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function apiPublicGet(path: string): Promise<Response> {
  return fetch(`${API_BASE}${path}`);
}

export async function apiPublicPost(
  path: string,
  body?: unknown
): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

// ─── Login / Logout ──────────────────────────────────────────────────────────

export async function login(
  username: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return {
        success: false,
        error: data.detail || "Invalid credentials. Please try again.",
      };
    }

    const data = await res.json();
    setTokens(data.access, data.refresh, data.is_staff, data.name, data.team_role ?? "");
    return { success: true };
  } catch {
    return { success: false, error: "Network error. Please try again." };
  }
}

export async function googleLogin(
  accessToken: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/google/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: accessToken }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return {
        success: false,
        error: data.non_field_errors?.[0] || "Google authentication failed.",
      };
    }

    const data = await res.json();
    // Social login returns tokens in a slightly different format (access and refresh)
    setTokens(data.access, data.refresh, data.user.is_staff, data.user.name, data.user.team_role ?? "");
    return { success: true };
  } catch {
    return { success: false, error: "Network error during Google login." };
  }
}

export function logout(): void {
  clearTokens();
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}
