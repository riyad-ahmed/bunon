/*
 * The maths behind the hero's hand-stitching animation, kept free of the DOM
 * so it can be unit tested. Distances are in SVG user units.
 */

/**
 * Splits a line of `length` into evenly spaced running stitches, returned as
 * [start, end] distances along it. The spacing is stretched slightly so the
 * stitches fit exactly: an open line starts and ends with a stitch, a closed
 * loop leaves one gap before it meets its own start.
 */
export function runningStitches(length, { stitch = 7, gap = 4.5, closed = false } = {}) {
  if (!(length > 0)) return []
  const period = stitch + gap
  const count = Math.max(1, Math.round((closed ? length : length + gap) / period))
  // Open: (count stitches + count - 1 gaps) fill the line. Closed: count of each.
  const scale = length / (count * period - (closed ? 0 : gap))
  return Array.from({ length: count }, (_, i) => {
    const start = i * period * scale
    return [start, Math.min(length, start + stitch * scale)]
  })
}

/**
 * Plans the needle's work: a short hop to the start of each line, sewing it at
 * a steady speed, then a hop to its resting place. `lines` is a list of
 * { length }. Returns { steps, total } with times in milliseconds.
 */
export function planStitching(lines, { speed = 220, hop = 380, delay = 0 } = {}) {
  const steps = []
  let time = delay
  const add = (step, duration) => {
    steps.push({ ...step, start: time, duration })
    time += duration
  }
  lines.forEach((line, index) => {
    add({ kind: 'hop', to: index }, hop)
    add({ kind: 'sew', line: index }, (line.length / speed) * 1000)
  })
  add({ kind: 'hop', to: 'rest' }, hop * 1.6)
  return { steps, total: time }
}

/**
 * The step under way at time `t`, with how far through it the needle is
 * (0–1). Before the first step it is { step: null, progress: 0 }; once the
 * plan is over it is the last step with progress 1.
 */
export function stepAt(plan, t) {
  const { steps } = plan
  if (steps.length === 0 || t < steps[0].start) return { step: null, progress: 0 }
  for (const step of steps) {
    if (t < step.start + step.duration) {
      return { step, progress: step.duration > 0 ? (t - step.start) / step.duration : 1 }
    }
  }
  return { step: steps.at(-1), progress: 1 }
}

/** Gentle start and finish, for the needle's hops. */
export function easeInOut(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

/** Turns angle `from` towards `to` (degrees) by `amount`, the short way round. */
export function turnTowards(from, to, amount) {
  const delta = ((((to - from) % 360) + 540) % 360) - 180
  return from + delta * amount
}
