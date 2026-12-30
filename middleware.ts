import { next } from '@vercel/functions'
import { isOwner } from './server/owner.js'

export const config = { matcher: '/private/:path*', runtime: 'nodejs' }

export default function middleware(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!isOwner(request, process.env)) return new Response('Not found', { status: 404, headers })
  return next({ headers })
}
