const API_URL = String(import.meta.env.VITE_API_URL ?? '').replace(/\/*$/, '/')
const TOKEN_KEY = 'agtg-scheduling-token'

export const session = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly messages: string[],
  ) {
    super(messages.join(' '))
  }
}

export const errorMessages = (error: unknown): string[] =>
  error instanceof ApiError
    ? error.messages
    : ['Something went wrong. Please try again.']

let onSessionExpired = () => {}
export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Set to false for public endpoints, so no login token is sent. */
  auth?: boolean
  /** Proves on public endpoints that someone signed in with Google. */
  memberSession?: string
}

export async function api<T>(
  path: string,
  { method = 'GET', body, auth = true, memberSession }: Options = {},
): Promise<T> {
  const token = auth ? session.get() : null
  let response: Response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(memberSession && { 'X-Member-Session': memberSession }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, [
      'Cannot reach the server. Check your connection and try again.',
    ])
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && token) onSessionExpired()
    const message =
      response.status < 500 && data?.message
        ? data.message
        : 'Something went wrong. Please try again.'
    throw new ApiError(response.status, [message].flat())
  }
  return data as T
}
