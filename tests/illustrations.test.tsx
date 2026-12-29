import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { groups } from '../src/bench/suite'
import { artKeys, Illustration, resolveArt } from '../src/landings/art'
import { ArtPicker } from '../src/landings/art/ArtPicker'

describe('category illustrations', () => {
  it('prefers a valid link, then a saved set, then Fold', () => {
    expect(resolveArt('orbit', 'pixel')).toBe('orbit')
    expect(resolveArt('removed', 'pixel')).toBe('pixel')
    expect(resolveArt('original', 'pixel')).toBe('original')
    expect(resolveArt(null, 'original')).toBe('original')
    expect(resolveArt('__proto__', 'constructor')).toBe('fold')
    expect(resolveArt(null, null)).toBe('fold')
  })

  it.each(artKeys)('draws four distinct, decorative vectors in %s', art => {
    const prints = groups.map(group => renderToStaticMarkup(<Illustration group={group} art={art} />))
    expect(new Set(prints).size).toBe(groups.length)
    for (const print of prints) {
      expect(print).toContain('aria-hidden="true"')
      expect(print).toMatch(/<(path|ellipse|rect|circle|polyline)\b/)
      expect(print).not.toMatch(/NaN|Infinity|<image\b/)
    }
  })

  it('keeps gradients and patterns local when a set appears both on the page and in the gallery', () => {
    const html = renderToStaticMarkup(<>
      <Illustration art="porcelain" group="Practical" />
      {artKeys.map(art => groups.map(group => <Illustration key={art + group} art={art} group={group} />))}
    </>)
    const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), match => match[1])
    expect(new Set(ids).size).toBe(ids.length)
    for (const [, target] of html.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(target)
  })
})

describe('illustration picker', () => {
  const noop = () => {}
  function picker(browsing: boolean) {
    return renderToStaticMarkup(<ArtPicker art="fold" browsing={browsing} open={noop} close={noop} select={noop} />)
  }

  afterEach(() => { vi.unstubAllGlobals() })

  it('keeps the gallery out of the landing page until it is opened', () => {
    const html = picker(false)
    expect(html).toContain('Browse illustrations, Fold')
    expect(html).toContain('Next illustration set')
    expect(html).not.toContain('<svg viewBox="0 0 150 120"')
    expect(html).not.toContain('<dialog')
  })

  it('previews each category per set and restores only recognized favorites', () => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(['orbit', 'missing', 'constructor']) })
    const html = picker(true)
    expect(html.match(/data-art=/g)).toHaveLength(artKeys.length * groups.length)
    const pressed = html.match(/<button[^>]*aria-pressed="true"[^>]*>/g) ?? []
    expect(pressed).toContainEqual(expect.stringContaining('Use Fold'))
    expect(pressed.filter(tag => tag.includes('Save '))).toEqual([expect.stringContaining('Save Orbit')])
  })
})
