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
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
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

/**
 * Sends one file as the raw request body (PUT) and reports progress, which fetch cannot do.
 * Used for video uploads: the backend streams the bytes on to Bunny Stream.
 */
export function apiUpload<T = unknown>(
  path: string,
  file: Blob,
  { onProgress, signal }: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const token = session.get();
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', base() + path);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onerror = () => reject(new Error('The connection dropped during the upload. Check your internet and try again.'));
    xhr.onabort = () => reject(new Error('Upload cancelled.'));
    xhr.ontimeout = () => reject(new Error('The upload timed out. Try again.'));
    xhr.onload = () => {
      let data: { message?: string | string[] } = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* empty body */ }
      if (xhr.status === 401) {
        session.clear();
        if (typeof window !== 'undefined') window.location.href = '/login';
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(data as T);
      reject(new Error(Array.isArray(data.message) ? data.message[0] : data.message || 'The upload failed. Try again.'));
    };
    signal?.addEventListener('abort', () => xhr.abort());
    xhr.send(file);
  });
}

/** A file behind sign in cannot be a plain link, so fetch it and hand back a local URL. */
export async function apiFileUrl(path: string): Promise<string> {
  const res = await fetch(base() + path, { headers: { Authorization: `Bearer ${session.get()}` } });
  if (!res.ok) throw new Error('Could not open the file.');
  return URL.createObjectURL(await res.blob());
}
