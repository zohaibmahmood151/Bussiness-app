const apiBaseUrl = (import.meta.env.VITE_API_URL || 'https://d3239w49yps1x8.cloudfront.net/api').replace(/\/$/, '')
export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error(`Could not connect to the backend at ${apiBaseUrl}. Make sure the backend is running.`)
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(data?.error || `The request failed (${response.status}).`)
    error.status = response.status
    throw error
  }
  return data
}
