import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { groups } from '../src/bench/suite'
import { artKeys, Illustration, resolveArt } from '../src/landings/art'

describe('category illustrations', () => {
  it('prefers a valid link, then a saved set, then the original drawings', () => {
    expect(resolveArt('orbit', 'pixel')).toBe('orbit')
    expect(resolveArt('removed', 'pixel')).toBe('pixel')
    expect(resolveArt('original', 'pixel')).toBe('original')
    expect(resolveArt('__proto__', 'constructor')).toBe('original')
    expect(resolveArt(null, null)).toBe('original')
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
