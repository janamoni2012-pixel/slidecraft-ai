export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  code?: string;
  canUseDemoMode?: boolean;
}

export async function fetchApiJson<T>(
  url: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type') || '';

    let payload: Record<string, unknown> | null = null;
    if (contentType.includes('application/json')) {
      payload = (await response.json()) as Record<string, unknown>;
    } else {
      const text = await response.text();
      payload = text ? { error: text.slice(0, 200) } : null;
    }

    if (!response.ok) {
      const errorMsg =
        (payload && typeof payload.error === 'string' && payload.error) ||
        (response.status === 429
          ? 'Too many requests right now. Please wait a moment before trying again.'
          : `Request failed with status ${response.status}.`);

      return {
        ok: false,
        status: response.status,
        error: errorMsg,
        code: payload && typeof payload.code === 'string' ? payload.code : undefined,
        canUseDemoMode: Boolean(payload && payload.canUseDemoMode),
      };
    }

    return {
      ok: true,
      status: response.status,
      data: payload as T,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Unable to reach the SlideCraft AI server. Check your connection and try again.',
      canUseDemoMode: true,
    };
  }
}

export function safeExternalUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
