// Advance one model per swipe, ignoring taps and motion along the other axis.
export function swipeStep(dx: number, dy: number, horizontal: boolean) {
  const travel = horizontal ? dx : dy
  const cross = horizontal ? dy : dx
  return Math.abs(travel) > Math.max(22, Math.abs(cross)) ? -Math.sign(travel) : 0
}
