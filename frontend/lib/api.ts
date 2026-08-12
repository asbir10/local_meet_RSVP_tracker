export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export interface ApiError {
  code: string;
  message: string;
}

export class ApiRequestError extends Error {
  code: string;
  status: number;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (res.status === 204) return undefined as unknown as T;

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err: ApiError = body?.error || { code: 'UNKNOWN', message: 'Something went wrong.' };
    throw new ApiRequestError(res.status, err.code, err.message);
  }

  return body.data as T;
}

export async function apiFetchWithMeta<T>(path: string, options: RequestInit = {}): Promise<{ data: T; pagination?: any }> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: ApiError = body?.error || { code: 'UNKNOWN', message: 'Something went wrong.' };
    throw new ApiRequestError(res.status, err.code, err.message);
  }
  return { data: body.data, pagination: body.pagination };
}
