import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
type Config = { secret: string; pin: string }
const pinPattern = /^\d{6}$/
const lifetime = 8 * 60 * 60 * 1000

function settings(env: Env): Config | undefined {
  const { WEBBENCH_SESSION_SECRET: secret, WEBBENCH_OWNER_PIN: pin } = env
  if (secret && secret.length >= 32 && pin && pinPattern.test(pin)) return { secret, pin }
}

function local(url: URL) {
  return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
}

function cookieName(url: URL) {
  return local(url) ? 'webbench_owner' : '__Host-webbench_owner'
}

function cookie(url: URL, token: string) {
  return `${cookieName(url)}=${token}; Path=/; Max-Age=${token ? lifetime / 1000 : 0}; HttpOnly; SameSite=Strict${local(url) ? '' : '; Secure'}`
}

// Changing either credential invalidates issued sessions. The cookie holds only
// an expiry and its signature, scoped to this deployment's origin.
function signature(config: Config, url: URL, expiresAt: number) {
  return createHmac('sha256', config.secret)
    .update(`webbench-owner-v1|${url.origin}|${config.pin}|${expiresAt}`)
    .digest('base64url')
}

function expiry(request: Request, url: URL, config: Config) {
  const prefix = cookieName(url) + '='
  const token = request.headers.get('cookie')?.split(';')
    .map(s => s.trim()).find(s => s.startsWith(prefix))?.slice(prefix.length)
  const parts = token && /^(\d{1,15})\.([\w-]{43})$/.exec(token)
  if (!parts || Number(parts[1]) <= Date.now()) return 0
  const expiresAt = Number(parts[1])
  return timingSafeEqual(Buffer.from(parts[2]), Buffer.from(signature(config, url, expiresAt))) ? expiresAt : 0
}

export function isOwner(request: Request, env: Env) {
  const config = settings(env)
  return !!config && !!expiry(request, new URL(request.url), config)
}

// Best effort per warm function instance. Do not trust forwarded IP headers
// from a local development client. Bound the map even under heavy traffic.
const failures = new Map<string, { count: number; reset: number }>()
const windowMs = 5 * 60 * 1000

function login(request: Request, url: URL, env: Env, config: Config, pin: string) {
  const forwarded = env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') : null
  const client = forwarded?.split(',')[0].trim().slice(0, 64) || 'local'
  const now = Date.now()
  const attempts = failures.get(client)
  if (attempts && attempts.reset > now && attempts.count >= 5) {
    const seconds = Math.ceil((attempts.reset - now) / 1000)
    return error(429, 'Too many attempts. Try again later.', { 'Retry-After': String(seconds) })
  }
  if (!timingSafeEqual(Buffer.from(pin), Buffer.from(config.pin))) {
    if (attempts && attempts.reset > now) attempts.count++
    else {
      if (failures.size >= 1024) failures.delete(failures.keys().next().value!)
      failures.set(client, { count: 1, reset: now + windowMs })
    }
    return error(401, 'Incorrect PIN.')
  }
  failures.delete(client)
  const expiresAt = now + lifetime
  return status(true, expiresAt, cookie(url, expiresAt + '.' + signature(config, url, expiresAt)))
}

const headers = { 'Cache-Control': 'private, no-store' }

function status(configured: boolean, expiresAt: number, setCookie?: string) {
  return Response.json({ unlocked: !!expiresAt, configured, expiresAt }, {
    headers: setCookie ? { ...headers, 'Set-Cookie': setCookie } : headers,
  })
}

function error(status: number, message: string, extra?: Record<string, string>) {
  return Response.json({ error: message }, { status, headers: { ...headers, ...extra } })
}

export async function ownerRequest(request: Request, env: Env): Promise<Response> {
  const { method } = request
  if (!['GET', 'POST', 'DELETE'].includes(method)) return error(405, 'Method not allowed.', { Allow: 'GET, POST, DELETE' })
  const url = new URL(request.url)
  const origin = request.headers.get('origin')
  if ((method !== 'GET' || origin !== null) && origin !== url.origin) return error(403, 'Invalid origin.')
  if (url.protocol !== 'https:' && !local(url)) return error(403, 'Use HTTPS to access prototypes.')

  const config = settings(env)
  if (method === 'GET') return status(!!config, config ? expiry(request, url, config) : 0)
  if (method === 'DELETE') return status(!!config, 0, cookie(url, ''))
  if (!config) return error(503, 'Owner access is not configured.')
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415, 'Expected JSON.')
  }
  if (Number(request.headers.get('content-length')) > 256) return error(413, 'Request too large.')
  const body = await request.text()
  if (body.length > 256) return error(413, 'Request too large.')
  let data
  try { data = JSON.parse(body) } catch { return error(400, 'Invalid JSON.') }
  if (typeof data?.pin !== 'string' || !pinPattern.test(data.pin) || Object.keys(data).length !== 1) {
    return error(400, 'Enter a six-digit PIN.')
  }
  return login(request, url, env, config, data.pin)
}
