const KEY = 'citywalk_api_base'
const DEFAULT_BASE = import.meta.env.VITE_API_BASE || '/api'

function normalize(v) {
  if (!v) return ''
  let s = v.trim().replace(/\/+$/, '')
  if (!/^https?:\/\//.test(s)) s = 'http://' + s
  if (!/\/api$/.test(s)) s += '/api'
  return s
}

export function getApiBase() {
  return normalize(localStorage.getItem(KEY)) || DEFAULT_BASE
}
export function setApiBase(v) {
  localStorage.setItem(KEY, normalize(v))
}
export function resetApiBase() {
  localStorage.removeItem(KEY)
}
