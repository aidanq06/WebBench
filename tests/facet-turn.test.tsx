import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FacetTurn, facetPose } from '../src/landings/art/FacetTurn'

const turn = 2 * Math.PI / 3

// A different face occupies each position after a turn. Match by projected
// corners and light, independently of the drawing order.
function projection(angle: number) {
  return facetPose(angle).map(({ d, fillOpacity }) => {
    const corners = d.match(/[\d.]+ [\d.]+/g)!
    return corners.sort().join(',') + ':' + fillOpacity
  }).sort()
}

describe('rotating Fold solid', () => {
  it('returns to the same silhouette and shading after each 120° step', () => {
    expect(projection(turn / 2)).not.toEqual(projection(0))
    expect(projection(turn)).toEqual(projection(0))
    expect(projection(turn * 2)).toEqual(projection(0))
  })

  it('starts the continuous and intermittent versions at the same printed pose', () => {
    const still = renderToStaticMarkup(<FacetTurn paused />)
    expect(renderToStaticMarkup(<FacetTurn continuous />)).toBe(still)
    expect(still.match(/<path /g)).toHaveLength(10)
    expect(still).toContain('rotate(10 75 60)')
    expect(still).toContain('75.00 29.00 105.00 77.00 45.00 77.00')
    expect(still).toContain('fill-opacity="0.480"')
  })
})
