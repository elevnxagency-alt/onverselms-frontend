const base = () =>
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:4000` : 'http://localhost:4000');

const KEY = 'onverse_token';

export const session = {
  get: (): string | null => (typeof window !== 'undefined' ? localStorage.getItem(KEY) : null),
  set: (t: string) => localStorage.setItem(KEY, t),
  clear: () => localStorage.removeItem(KEY),
};

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
}

export async function api<T = unknown>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
  const token = session.get();
  const res = await fetch(base() + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && !path.startsWith('/auth/login')) {
    session.clear();
    if (typeof window !== 'undefined') window.location.href = '/login';
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(Array.isArray(data.message) ? data.message[0] : data.message || 'Something went wrong. Try again.');
  }
  return data as T;
}

/** For catch blocks: `catch (x) { setErr(errMsg(x)) }` */
export const errMsg = (x: unknown) => (x instanceof Error ? x.message : 'Something went wrong. Try again.');
