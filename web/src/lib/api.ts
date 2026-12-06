import { useQuery, useMutation, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";

const BASE = (import.meta.env.VITE_API_BASE as string) || "/api";

function getToken() {
  return localStorage.getItem("jeal_token") || "";
}

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const controller = new AbortController();
  // Hard timeout so a hanging request can never keep a screen in "loading" forever.
  const timer = setTimeout(() => controller.abort(), 20_000);
  // Send the token via Authorization header AND a custom header AND a query
  // param (for GETs) so it survives proxies that strip the Authorization header.
  let url = BASE + path;
  const method = (opts.method || "GET").toUpperCase();
  if (token && method === "GET" && !url.includes("token=")) {
    url += (url.includes("?") ? "&" : "?") + "token=" + encodeURIComponent(token);
  }
  let res: Response;
  try {
    res = await fetch(url, {
      ...opts,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}`, "X-Auth-Token": token } : {}),
        ...(opts.headers || {}),
      },
    });
  } catch (e: any) {
    clearTimeout(timer);
    const err = new Error(e?.name === "AbortError" ? "الطلب استغرق وقتاً طويلاً، حاول مجدداً" : "تعذّر الاتصال بالخادم") as any;
    err.status = 0;
    throw err;
  }
  clearTimeout(timer);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(data?.error || `طلب فاشل (${res.status})`) as any;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const apiGet = <T = any>(path: string) => api<T>(path);
export const apiPost = <T,>(path: string, body?: unknown) =>
  api<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
export const apiPatch = <T,>(path: string, body?: unknown) =>
  api<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined });
export const apiDelete = <T,>(path: string) => api<T>(path, { method: "DELETE" });

export const qk = (...parts: string[]) => ["api", ...parts].join("/");

export function useApi<T>(key: string, path: string, opts?: UseQueryOptions<T>) {
  return useQuery({ queryKey: [key], queryFn: () => apiGet<T>(path), ...opts });
}

export function useMutationApi<T>(fn: (vars: any) => Promise<T>, onSuccess?: (data: T) => void) {
  return useMutation({ mutationFn: fn, onSuccess });
}

export function useInvalidate() {
  const c = useQueryClient();
  return (key: string) => c.invalidateQueries({ queryKey: [key] });
}
