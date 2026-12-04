

function decodePayload(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length < 2) return null
  try {
    let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    while (b64.length % 4) b64 += '='
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder('utf-8').decode(bytes))
  } catch (e) {
    return null
  }
}

export function getTokenExp(token) {
  const payload = decodePayload(token)
  return payload && typeof payload.exp === 'number' ? payload.exp : null
}

export function isTokenExpired(token, skewSec = 30) {
  const exp = getTokenExp(token)
  if (exp == null) return false
  return Date.now() / 1000 >= exp - skewSec
}
