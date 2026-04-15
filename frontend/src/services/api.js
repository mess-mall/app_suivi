const BASE = ''

function q(filtre = {}) {
  const p = new URLSearchParams()
  if (filtre.superviseur) p.append('superviseur', filtre.superviseur)
  if (filtre.controleur)  p.append('controleur',  filtre.controleur)
  if (filtre.agent)       p.append('agent',        filtre.agent)
  const s = p.toString()
  return s ? `?${s}` : ''
}

async function call(path) {
  const res = await fetch(BASE + path)
  if (!res.ok) throw new Error(`Erreur ${res.status}`)
  return res.json()
}

export async function login(username, password) {
  const res = await fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Identifiants incorrects')
  }
  return res.json()
}

export const getHierarchie  = ()       => call('/api/hierarchie')
export const getResume      = (f = {}) => call(`/api/resume${q(f)}`)
export const getAvancement  = (f = {}) => call(`/api/avancement${q(f)}`)
export const getQualite     = (f = {}) => call(`/api/qualite${q(f)}`)
export const getPerformance = (f = {}) => call(`/api/performance${q(f)}`)
export const getOperations  = (f = {}) => call(`/api/operations${q(f)}`)
