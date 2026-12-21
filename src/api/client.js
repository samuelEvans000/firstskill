const env = import.meta.env;

export const API_BASE = (env.VITE_API_URL || '/api/v1').replace(/\/$/, '');

// Sample backend: on by default in dev only. A production build never fakes bookings unless asked to.
export const USE_MOCK = env.VITE_USE_MOCK ? env.VITE_USE_MOCK === 'true' : env.DEV;

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const GENERIC = 'Something went wrong on our side. Please try again in a moment.';

export async function request(method, path, { body, query, blob = false } = {}) {
  if (USE_MOCK) {
    const { handle } = await import('./mock/server.js');
    return handle(method, path, { body, query });
  }

  const params = new URLSearchParams(Object.entries(query ?? {}).filter(([, v]) => v != null));
  const url = `${API_BASE}${path}${params.size ? `?${params}` : ''}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include', // the session is an httpOnly cookie
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'We couldn’t reach the server. Check your connection and try again.');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new ApiError(res.status, err?.error?.code ?? 'UNKNOWN', err?.error?.message ?? GENERIC);
  }
  if (res.status === 204) return null;
  return blob ? res.blob() : res.json();
}
