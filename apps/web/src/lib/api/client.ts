/**
 * API Client Configuration & Latency Simulation Utilities.
 *
 * When the ASP.NET Core backend in `apps/api` is ready:
 * 1. Set NEXT_PUBLIC_API_BASE_URL (e.g. https://api.scholarflow.edu/api/v1)
 * 2. Replace individual mock service functions with `apiFetch(...)` calls below.
 */

export const API_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  useMockData: process.env.NEXT_PUBLIC_USE_MOCK_API !== "false",
  defaultMockDelayMs: 220,
} as const;

/**
 * Simulates realistic network round-trip latency for mock service calls.
 */
export async function simulateLatency(
  ms: number = API_CONFIG.defaultMockDelayMs
): Promise<void> {
  if (ms <= 0) return;
  const jitter = Math.floor(Math.random() * 70);
  await new Promise((resolve) => setTimeout(resolve, ms + jitter));
}

/**
 * Standard multitenant headers expected by the future ASP.NET Core backend.
 */
export function buildTenantHeaders(
  tenantId: string,
  extra?: HeadersInit
): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-Tenant-Id": tenantId,
    ...extra,
  };
}

/**
 * Typed HTTP fetch wrapper pre-wired for the upcoming ASP.NET Core API.
 */
export async function apiFetch<T>(
  path: string,
  tenantId: string,
  init?: RequestInit
): Promise<T> {
  const url = `${API_CONFIG.baseUrl}${path}`;
  const response = await fetch(url, {
    ...init,
    headers: buildTenantHeaders(tenantId, init?.headers),
  });

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(`API Error (${response.status}): ${message}`);
  }

  return (await response.json()) as T;
}
