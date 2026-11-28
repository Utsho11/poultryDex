import { API_BASE_URL } from "../config";

let activeFarmIdMemory: string | null = null;

export function setActiveFarmIdMemory(id: string | null) {
  activeFarmIdMemory = id;
}

export function getActiveFarmIdMemory(): string | null {
  return activeFarmIdMemory;
}

let onUnauthorizedCallback: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  onUnauthorizedCallback = handler;
}

export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null,
  farmId?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const effectiveFarmId = farmId || activeFarmIdMemory;
  if (effectiveFarmId) headers["x-farm-id"] = effectiveFarmId;

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const response = await fetch(`${API_BASE_URL}${normalizedEndpoint}`, {
    ...options,
    headers,
  });

  let data: any;
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();
    throw new Error(
      `Server returned error (${response.status}): ${text.substring(0, 100)}`,
    );
  }

  if (response.status === 401) {
    if (onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    throw new Error(data.error || "Session expired. Please log in again.");
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || "Request failed");
  }

  if (
    data &&
    typeof data === "object" &&
    data.success === true &&
    "data" in data
  ) {
    return data.data;
  }
  return data;
}

export default apiFetch;
