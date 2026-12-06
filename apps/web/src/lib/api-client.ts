export class ApiUnavailableError extends Error {
  constructor(message = "The API server is unavailable.") {
    super(message);
    this.name = "ApiUnavailableError";
  }
}

export class ApiResponseError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiResponseError";
  }
}

export type ApiRequestOptions = { authenticated?: boolean };

export function apiConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_API_URL);
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: ApiRequestOptions = {},
): Promise<T | null> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) return null;

  const authenticated = options.authenticated !== false;
  const token = window.localStorage.getItem("gather-api-token");
  if (authenticated && !token) return null;

  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(authenticated && token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiUnavailableError();
  }

  if (!response.ok) {
    const body = await response.text();
    let message = body || `API request failed (${response.status}).`;
    try {
      const parsed = JSON.parse(body) as { message?: string | string[] };
      if (parsed.message) message = Array.isArray(parsed.message) ? parsed.message.join(" ") : parsed.message;
    } catch {
      // Keep the response body as the error when it isn't JSON.
    }
    if (response.status >= 500) throw new ApiUnavailableError(message);
    throw new ApiResponseError(message, response.status);
  }

  if (response.status === 204) return null;
  const body = await response.text();
  if (!body.trim()) return null;
  return JSON.parse(body) as T;
}
