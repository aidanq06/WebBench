import { randomBytes } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import middleware from '../middleware'
import handler from '../api/owner'
import { isOwner, ownerRequest } from '../server/owner'

const env = { WEBBENCH_OWNER_PIN: '012345', WEBBENCH_SESSION_SECRET: randomBytes(32).toString('hex') }
const origin = 'https://webbench.example'
const input = { pin: env.WEBBENCH_OWNER_PIN }

function post(data: unknown, headers: Record<string, string> = {}, host = origin) {
  return new Request(host + '/api/owner', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8', Origin: host, ...headers },
    body: JSON.stringify(data),
  })
}

function get(cookie = '', host = origin) {
  return new Request(host + '/api/owner', { headers: { cookie } })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('prototype owner access', () => {
  it('fails closed without a six-digit PIN and a separate session secret', async () => {
    for (const values of [{}, { ...env, WEBBENCH_OWNER_PIN: '123' }, { ...env, WEBBENCH_SESSION_SECRET: 'short' }]) {
      const response = await ownerRequest(get(), values)
      expect(response.headers.get('cache-control')).toContain('no-store')
      expect(await response.json()).toEqual({ unlocked: false, configured: false, expiresAt: 0 })
      expect((await ownerRequest(post(input), values)).status).toBe(503)
      expect(isOwner(get(), values)).toBe(false)
    }
  })

  it('uses a signed HttpOnly cookie for eight hours and clears it on lock', async () => {
    vi.useFakeTimers()
    vi.stubEnv('WEBBENCH_OWNER_PIN', env.WEBBENCH_OWNER_PIN)
    vi.stubEnv('WEBBENCH_SESSION_SECRET', env.WEBBENCH_SESSION_SECRET)
    const ttl = 8 * 60 * 60 * 1000
    const expiresAt = Date.now() + ttl
    const response = await handler.fetch(post(input))
    const header = response.headers.get('set-cookie')!
    expect(header).toMatch(/^__Host-webbench_owner=\d+\.[\w-]{43};/)
    for (const attribute of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/', 'Max-Age=28800']) {
      expect(header).toContain(attribute)
    }
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(await response.json()).toEqual({ unlocked: true, configured: true, expiresAt })
    const cookie = header.split(';')[0]
    const request = get('theme=dark; ' + cookie + '; other=1')
    expect(isOwner(request, env)).toBe(true)
    expect(await (await handler.fetch(request)).json()).toEqual({ unlocked: true, configured: true, expiresAt })
    const lock = await handler.fetch(new Request(request, { method: 'DELETE', headers: { origin, cookie } }))
    expect(lock.headers.get('set-cookie')).toMatch(/^__Host-webbench_owner=;.*Max-Age=0/)
    expect(await lock.json()).toEqual({ unlocked: false, configured: true, expiresAt: 0 })
    vi.advanceTimersByTime(ttl)
    expect(isOwner(request, env)).toBe(false)
    expect((await (await handler.fetch(request)).json()).unlocked).toBe(false)
  })

  it('serves private Vercel assets only to an authenticated browser and prevents shared caching', async () => {
    vi.stubEnv('WEBBENCH_OWNER_PIN', env.WEBBENCH_OWNER_PIN)
    vi.stubEnv('WEBBENCH_SESSION_SECRET', env.WEBBENCH_SESSION_SECRET)
    const asset = origin + '/private/PrototypeTools-example.js'
    const blocked = middleware(new Request(asset))
    expect(blocked.status).toBe(404)
    expect(blocked.headers.has('x-middleware-next')).toBe(false)
    expect(blocked.headers.get('cache-control')).toContain('no-store')
    const issued = await handler.fetch(post(input))
    const cookie = issued.headers.get('set-cookie')!.split(';')[0]
    const passed = middleware(new Request(asset, { headers: { cookie } }))
    expect(passed.headers.get('x-middleware-next')).toBe('1')
    expect(passed.headers.get('cache-control')).toBe('private, no-store')
  })

  it('rejects altered, foreign or stale cookies when serving protected files', async () => {
    const issued = await ownerRequest(post(input), env)
    const cookie = issued.headers.get('set-cookie')!.split(';')[0]
    expect(isOwner(get(cookie), env)).toBe(true)
    expect(isOwner(get(cookie, 'https://preview.example'), env)).toBe(false)
    expect(isOwner(get(cookie), { ...env, WEBBENCH_OWNER_PIN: '234567' })).toBe(false)
    expect(isOwner(get(cookie), { ...env, WEBBENCH_SESSION_SECRET: env.WEBBENCH_SESSION_SECRET + 'x' })).toBe(false)
    for (const changed of ['', 'other_' + cookie, cookie.slice(0, -1), cookie.replace(/\d+\./, '9999999999999.')]) {
      expect(isOwner(get(changed), env)).toBe(false)
    }
  })

  it('allows plain HTTP only for local development', async () => {
    const host = 'http://localhost:5173'
    const response = await ownerRequest(post(input, {}, host), env)
    const cookie = response.headers.get('set-cookie')!
    expect(cookie).not.toContain('Secure')
    expect(isOwner(get(cookie.split(';')[0], host), env)).toBe(true)
    expect((await ownerRequest(post(input, {}, 'http://webbench.example'), env)).status).toBe(403)
  })

  it('checks request origin, method, content type and body shape before login', async () => {
    expect((await ownerRequest(new Request(get(), { method: 'PUT' }), env)).status).toBe(405)
    expect((await ownerRequest(new Request(get(), { method: 'DELETE' }), env)).status).toBe(403)
    expect((await ownerRequest(post(input, { Origin: 'https://elsewhere.example' }), env)).status).toBe(403)
    expect((await ownerRequest(post(input, { 'Content-Type': 'text/plain' }), env)).status).toBe(415)
    expect((await ownerRequest(post('x'.repeat(257)), env)).status).toBe(413)
    const malformed = new Request(origin + '/api/owner', {
      method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: '{',
    })
    expect((await ownerRequest(malformed, env)).status).toBe(400)
    for (const body of [null, { pin: 123456 }, { pin: 'abcxyz' }, { ...input, role: 'owner' }]) {
      expect((await ownerRequest(post(body), env)).status).toBe(400)
    }
  })

  it('throttles failed attempts per Vercel client without blocking reads or other clients', async () => {
    vi.useFakeTimers()
    const vercel = { ...env, VERCEL: '1' }
    const client = { 'x-vercel-forwarded-for': '192.0.2.5' }
    for (let i = 0; i < 5; i++) {
      const response = await ownerRequest(post({ pin: '111111' }, client), vercel)
      expect(response.status).toBe(401)
      expect(response.headers.has('set-cookie')).toBe(false)
    }
    const blocked = await ownerRequest(post(input, client), vercel)
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('retry-after')).toBe('300')
    expect((await ownerRequest(new Request(get(), { headers: client }), vercel)).status).toBe(200)
    expect((await ownerRequest(post(input, { 'x-vercel-forwarded-for': '192.0.2.6' }), vercel)).status).toBe(200)
    vi.advanceTimersByTime(300000)
    expect((await ownerRequest(post(input, client), vercel)).status).toBe(200)
  })
})
