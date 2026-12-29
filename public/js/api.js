export class ApiError extends Error {
  constructor(status, { error, fields = {} }) {
    super(error);
    this.status = status;
    this.fields = fields;
  }
}

/** Sends JSON to the server and returns its JSON answer, or throws an ApiError. */
export async function request(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { error: 'No connection. Check your internet and try again.' });
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({ error: 'Something went wrong. Please try again.' }));
  if (!response.ok) throw new ApiError(response.status, data);
  return data;
}
