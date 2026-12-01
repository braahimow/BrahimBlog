export const readAuthResponse = async (response, fallbackMessage) => {
  const body = await response.text()
  let result

  try {
    result = body ? JSON.parse(body) : null
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  }

  if (!result || typeof result !== "object" || Array.isArray(result)) {
    const message = response.ok
      ? "The server returned an invalid response. Please try again."
      : `The server returned an invalid response (HTTP ${response.status}). Make sure the backend is running and try again.`
    throw new Error(message)
  }

  if (!response.ok) {
    throw new Error(result.error || fallbackMessage)
  }

  return result
}
