import type { TestCase } from '../../bench/suite'

export type ArtProps = {
  group: TestCase['group']
  /** Unique prefix for gradients and masks, including when previewed in the gallery. */
  id: string
}
