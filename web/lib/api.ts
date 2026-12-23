export const LOCAL_API_BASE =
  process.env.NEXT_PUBLIC_TECHASSIST_API || "http://127.0.0.1:8000";

export async function postLocalApi<T>(
  path: string,
  body: unknown,
  timeoutMs = 6000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${LOCAL_API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: `API returned HTTP ${res.status}` };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return {
      ok: false,
      error: "Local API (127.0.0.1:8000) unreachable — running in client-only static mode.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function getLocalApi<T>(
  path: string,
  timeoutMs = 5000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${LOCAL_API_BASE}${path}`, { signal: controller.signal });
    if (!res.ok) {
      return { ok: false, error: `API returned HTTP ${res.status}` };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return {
      ok: false,
      error: "Local API (127.0.0.1:8000) unreachable — start `techassist serve` or `python -m api.server`.",
    };
  } finally {
    clearTimeout(timer);
  }
}
