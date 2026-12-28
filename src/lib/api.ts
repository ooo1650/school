import { demoFetch } from '@/demo/server';

const BASE = '/api/v1';
const AJAX = { 'X-Requested-With': 'XMLHttpRequest' };
const SCHOOL_KEY = 'selected-school';

export type FieldErrors = Record<string, unknown>;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: FieldErrors | null;

  constructor(status: number, code: string, message: string, fields: FieldErrors | null = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export interface Page<T> {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  results: T[];
}

export type Params = Record<string, string | number | boolean | undefined>;

// Kept in memory only, so injected scripts can't read it from storage.
let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionExpired: () => void = () => {};

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler;
};

/** The school a Super Admin has opened. School users never need this. */
export const selectedSchool = {
  get: () => sessionStorage.getItem(SCHOOL_KEY),
  set: (id: number) => sessionStorage.setItem(SCHOOL_KEY, String(id)),
  clear: () => sessionStorage.removeItem(SCHOOL_KEY),
};

async function requestRefresh(): Promise<boolean> {
  const response = await demoFetch(`${BASE}/auth/refresh/`, { method: 'POST', headers: AJAX });
  if (response.status === 401 || response.status === 403) {
    accessToken = null;
    return false;
  }
  if (!response.ok) throw await toError(response);
  accessToken = ((await response.json()) as { access: string }).access;
  return true;
}

/**
 * Refresh tokens work once, and reuse ends every session. So one refresh runs at a time,
 * in this tab (shared promise) and across tabs (Web Lock).
 */
export function refreshSession(): Promise<boolean> {
  refreshing ??= refreshWithLock().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function refreshWithLock(): Promise<boolean> {
  return navigator.locks
    ? await navigator.locks.request('refresh-session', requestRefresh)
    : await requestRefresh();
}

async function toError(response: Response): Promise<ApiError> {
  try {
    const { error } = (await response.json()) as {
      error: { code: string; message: string; fields: FieldErrors | null };
    };
    return new ApiError(response.status, error.code, error.message, error.fields);
  } catch {
    return new ApiError(response.status, 'server_error', response.statusText);
  }
}

function send(method: string, path: string, body?: unknown, params?: Params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const headers: Record<string, string> = { ...AJAX };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const school = selectedSchool.get();
  if (school) headers['X-School-ID'] = school;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const suffix = query.size ? `?${query}` : '';
  return demoFetch(`${BASE}${path}${suffix}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
}

async function authorised(method: string, path: string, body?: unknown, params?: Params) {
  let response = await send(method, path, body, params);
  if (response.status === 401 && accessToken) {
    if (await refreshSession()) response = await send(method, path, body, params);
    if (response.status === 401) onSessionExpired();
  }
  if (!response.ok) throw await toError(response);
  return response;
}

async function request<T>(method: string, path: string, body?: unknown, params?: Params) {
  const response = await authorised(method, path, body, params);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** Files need the access token, so they are fetched here instead of opened as a link. */
export async function download(path: string, params?: Params): Promise<void> {
  const response = await authorised('GET', path, undefined, params);
  const name = /filename="([^"]+)"/.exec(response.headers.get('Content-Disposition') ?? '')?.[1];
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = name ?? 'download';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>('GET', path, undefined, params),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
};

/** Every page of a list, for drop-down options. */
export async function listAll<T>(path: string, params?: Params): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; ; page++) {
    const data = await api.get<Page<T>>(path, { ...params, page, page_size: 200 });
    rows.push(...data.results);
    if (page >= data.total_pages) return rows;
  }
}
