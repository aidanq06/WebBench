import type { Connect, Plugin } from 'vite'
import { isOwner, ownerRequest } from './owner.ts'

// Use the same session endpoint and asset checks in Vite dev and preview.
export function ownerAccess(env: Record<string, string | undefined>): Plugin {
  const handle: Connect.NextHandleFunction = async (req, res, next) => {
    try {
      const protocol = 'encrypted' in req.socket && req.socket.encrypted ? 'https' : 'http'
      const url = new URL(req.url!, protocol + '://' + req.headers.host)
      const path = decodeURIComponent(url.pathname)
      const api = path === '/api/owner'
      if (!api && !/^\/(private|prototype)(\/|$)/.test(path) && !path.startsWith('/src/landings/PrototypeTools')) {
        return next()
      }
      const headers = new Headers()
      for (const name of ['origin', 'cookie', 'content-type', 'content-length']) {
        const value = req.headers[name]
        if (typeof value === 'string') headers.set(name, value)
      }
      let body = ''
      if (api && req.method === 'POST') {
        for await (const chunk of req) {
          body += chunk
          if (body.length > 256) break
        }
      }
      const request = new Request(url, { method: req.method, headers, body: body || undefined })
      res.setHeader('Cache-Control', 'private, no-store')
      if (!api) {
        if (isOwner(request, env)) return next()
        res.writeHead(404).end()
        return
      }
      const response = await ownerRequest(request, env)
      response.headers.forEach((value, key) => res.setHeader(key, value))
      res.writeHead(response.status).end(await response.text())
    } catch {
      res.writeHead(400).end()
    }
  }
  return {
    name: 'webbench-owner',
    configureServer(server) { server.middlewares.use(handle) },
    configurePreviewServer(server) { server.middlewares.use(handle) },
  }
}
