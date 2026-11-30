import assert from 'node:assert/strict'
import test from 'node:test'
import { easeInOut, planStitching, runningStitches, stepAt, turnTowards } from './stitching.js'

const close = (a, b) => Math.abs(a - b) < 1e-9

test('an open line starts and ends with a stitch', () => {
  const stitches = runningStitches(100, { stitch: 7, gap: 4.5 })
  assert.equal(stitches[0][0], 0)
  assert.ok(close(stitches.at(-1)[1], 100))
  for (let i = 1; i < stitches.length; i++) {
    assert.ok(stitches[i][0] > stitches[i - 1][1], 'a gap between stitches')
  }
})

test('a closed loop leaves a gap before meeting its own start', () => {
  const stitches = runningStitches(115, { stitch: 7, gap: 4.5, closed: true })
  assert.equal(stitches.length, 10)
  assert.ok(stitches.at(-1)[1] < 115)
  assert.ok(close(115 - stitches.at(-1)[1], stitches[1][0] - stitches[0][1]))
})

test('a very short line still gets one stitch; no length gets none', () => {
  assert.deepEqual(runningStitches(3), [[0, 3]])
  assert.deepEqual(runningStitches(0), [])
  assert.deepEqual(runningStitches(Number.NaN), [])
})

test('the plan hops to each line, sews it, then rests', () => {
  const plan = planStitching([{ length: 220 }, { length: 110 }], { speed: 220, hop: 400, delay: 1000 })
  assert.deepEqual(
    plan.steps.map((step) => [step.kind, step.line ?? step.to, step.start, step.duration]),
    [
      ['hop', 0, 1000, 400],
      ['sew', 0, 1400, 1000],
      ['hop', 1, 2400, 400],
      ['sew', 1, 2800, 500],
      ['hop', 'rest', 3300, 640],
    ],
  )
  assert.equal(plan.total, 3940)
})

test('stepAt finds the step under way and how far through it is', () => {
  const plan = planStitching([{ length: 220 }], { speed: 220, hop: 400, delay: 100 })
  assert.deepEqual(stepAt(plan, 0), { step: null, progress: 0 })
  assert.equal(stepAt(plan, 300).step.kind, 'hop')
  assert.ok(close(stepAt(plan, 300).progress, 0.5))
  assert.equal(stepAt(plan, 1000).step.kind, 'sew')
  assert.ok(close(stepAt(plan, 1000).progress, 0.5))
  const end = stepAt(plan, 99999)
  assert.equal(end.step.to, 'rest')
  assert.equal(end.progress, 1)
})

test('easing and turning', () => {
  assert.equal(easeInOut(0), 0)
  assert.equal(easeInOut(1), 1)
  assert.equal(easeInOut(0.5), 0.5)
  assert.equal(turnTowards(350, 10, 0.5), 360)
  assert.equal(turnTowards(10, 350, 1), -10)
  assert.equal(turnTowards(0, 90, 0.25), 22.5)
})
