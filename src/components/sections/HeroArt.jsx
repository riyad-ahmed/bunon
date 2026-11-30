import { useEffect, useRef } from 'react'
import { cx } from '@/lib/cx'
import { prefersReducedMotion } from '@/lib/scroll'
import { easeInOut, planStitching, runningStitches, stepAt, turnTowards } from '@/lib/stitching'
import styles from './HeroArt.module.css'

/*
 * A needle hand-stitching a lotus — the classic flower of Bengali nakshi
 * kantha — in running stitch, inside an embroidery hoop. It sews once when
 * the page opens (only while the hoop is on screen), then the needle rests
 * and the hoop floats gently. Visitors who prefer reduced motion see the
 * finished embroidery straight away.
 */

// The motif, in the order it is sewn (viewBox units; the hoop is centred on 220, 220)
const LINES = [
  { d: 'M220 108C244 140 248 186 220 236C192 186 196 140 220 108Z', tone: 'gold' },
  { d: 'M220 130V212', tone: 'cream' },
  { d: 'M214 240C186 226 162 192 160 150C190 164 210 196 214 240Z', tone: 'gold' },
  { d: 'M208 246C172 248 136 228 116 196C152 192 188 210 208 246Z', tone: 'gold' },
  { d: 'M226 240C254 226 278 192 280 150C250 164 230 196 226 240Z', tone: 'gold' },
  { d: 'M232 246C268 248 304 228 324 196C288 192 252 210 232 246Z', tone: 'gold' },
  { d: 'M164 254C196 272 244 272 276 254', tone: 'gold' },
  { d: 'M220 266C214 290 226 312 220 340', tone: 'cream' },
  { d: 'M219 316C204 296 176 284 146 290C158 314 190 330 219 316Z', tone: 'cream' },
  { d: 'M213 313Q188 304 160 294', tone: 'cream' },
  { d: 'M221 302C236 280 264 268 296 272C286 296 254 314 221 302Z', tone: 'cream' },
  { d: 'M227 299Q256 288 284 277', tone: 'cream' },
]

// French knots, sewn last (they pop in one by one)
const KNOTS = [-150, -130, -110, -90, -70, -50, -30]
  .map((deg) => [220 + 124 * Math.cos((deg * Math.PI) / 180), 214 + 124 * Math.sin((deg * Math.PI) / 180)])
  .concat([
    [178, 342],
    [262, 342],
  ])

// Where the needle waits before and after sewing; the tip points along `angle`
const REST = { x: 344, y: 296, angle: -38 }

const NEEDLE_EYE = 55 // distance from the tip back to the eye
const TIMING = { speed: 270, hop: 360, delay: 1300 }
const KNOT_STAGGER = 110 // ms between knots, matching the CSS

const PEEK = 1 // distance used to measure which way a line runs
const deg = (radians) => (radians * 180) / Math.PI

/** Measures each guide path and splits it into stitches. */
function measure(guides) {
  return guides.map((guide) => {
    const length = guide.getTotalLength()
    const point = (s) => guide.getPointAtLength(Math.min(length, Math.max(0, s)))
    const closed = /z\s*$/i.test(guide.getAttribute('d'))
    const stitches = runningStitches(length, { closed }).map(([a, b]) => ({ a, b, from: point(a), to: point(b) }))
    const angleAt = (s) => {
      const p = point(Math.min(s, length - PEEK) - PEEK)
      const q = point(Math.max(s, PEEK) + PEEK)
      return deg(Math.atan2(q.y - p.y, q.x - p.x))
    }
    // (SVG points keep x and y on their prototype, so they can't be spread)
    const at = (s) => ({ x: point(s).x, y: point(s).y, angle: angleAt(s) })
    const start = at(0)
    const end = at(length)
    return { length, point, stitches, angleAt, start, end }
  })
}

const pathOf = (stitches, head, point) => {
  let d = ''
  for (const { a, b, from, to } of stitches) {
    if (a >= head) break
    const tip = b <= head ? to : point(head)
    d += `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`
  }
  return d
}

export default function HeroArt({ className, style }) {
  const svgRef = useRef(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined

    const lines = measure([...svg.querySelectorAll('[data-guide]')])
    const sewn = [...svg.querySelectorAll('[data-sewn]')]
    const needle = svg.querySelector('[data-needle]')
    const shadow = svg.querySelector('[data-needle-shadow]')
    const thread = svg.querySelector('[data-thread]')
    const plan = planStitching(lines, TIMING)
    const finishAt = plan.total + KNOTS.length * KNOT_STAGGER + 400

    const drawn = sewn.map(() => '')
    const state = { x: REST.x, y: REST.y, angle: REST.angle, fx: REST.x, fy: REST.y, tone: 'gold' }

    const setSewn = (index, d) => {
      if (drawn[index] === d) return
      drawn[index] = d
      sewn[index].setAttribute('d', d)
    }

    /** Places everything as it is `t` ms into the plan; `dt` smooths the motion. */
    const draw = (t, dt) => {
      const { step, progress } = stepAt(plan, t)
      let target = REST
      let lift = 0
      let fabric = { x: REST.x, y: REST.y } // where the thread goes into the cloth
      let sewing = -1 // index of the line being sewn
      let head = 0

      if (step?.kind === 'hop') {
        const toIndex = step.to === 'rest' ? lines.length : step.to
        const from = toIndex === 0 ? REST : lines[toIndex - 1].end
        const to = step.to === 'rest' ? REST : lines[toIndex].start
        const e = easeInOut(progress)
        target = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, angle: turnTowards(from.angle, to.angle, e) }
        lift = Math.sin(Math.PI * progress) * 6
        fabric = toIndex === 0 ? REST : from
        sewing = toIndex - 0.5
        state.tone = LINES[Math.min(toIndex, LINES.length - 1)].tone
      } else if (step?.kind === 'sew') {
        const line = lines[step.line]
        head = progress * line.length
        const p = line.point(head)
        target = { x: p.x, y: p.y, angle: line.angleAt(head) }
        lift = 0.8 + 0.8 * Math.sin((head / 11.5) * Math.PI * 2)
        const current = line.stitches.findLast((s) => s.a <= head)
        fabric = current && head >= current.b ? current.to : p
        sewing = step.line
        state.tone = LINES[step.line].tone
      } else if (!step) {
        sewing = -1
      }

      // Lines already finished are drawn whole; the one under way up to the needle
      lines.forEach((line, index) => {
        if (index < sewing) setSewn(index, pathOf(line.stitches, Infinity, line.point))
        else if (index === sewing) setSewn(index, pathOf(line.stitches, head, line.point))
        else setSewn(index, '')
      })

      // Ease the needle and the thread towards where they should be
      const k = dt === Infinity ? 1 : 1 - Math.exp(-dt / 55)
      state.angle = turnTowards(state.angle, target.angle, k)
      state.x = target.x
      state.y = target.y - lift
      const kf = dt === Infinity ? 1 : 1 - Math.exp(-dt / 90)
      state.fx += (fabric.x - state.fx) * kf
      state.fy += (fabric.y - state.fy) * kf

      const a = state.angle.toFixed(2)
      needle.setAttribute('transform', `translate(${state.x.toFixed(2)} ${state.y.toFixed(2)}) rotate(${a})`)
      shadow.setAttribute(
        'transform',
        `translate(${(target.x + 2.5 + lift * 1.4).toFixed(2)} ${(target.y + 3.5 + lift * 1.1).toFixed(2)}) rotate(${a})`,
      )
      shadow.style.opacity = String(Math.max(0.15, 0.5 - lift * 0.05))

      // Thread: from the cloth up to the needle's eye in a slack curve, plus a short tail
      const r = (state.angle * Math.PI) / 180
      const ex = state.x - Math.cos(r) * NEEDLE_EYE
      const ey = state.y - Math.sin(r) * NEEDLE_EYE
      const mx = (state.fx + ex) / 2
      const my = (state.fy + ey) / 2
      const sag = 16 + Math.hypot(ex - state.fx, ey - state.fy) * 0.18
      const tx = ex - Math.cos(r) * 26
      const ty = ey - Math.sin(r) * 26 + 14
      thread.setAttribute(
        'd',
        `M${state.fx.toFixed(1)} ${state.fy.toFixed(1)}Q${(mx + 6).toFixed(1)} ${(my + sag).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}` +
          `Q${(ex - Math.cos(r) * 14).toFixed(1)} ${(ey - Math.sin(r) * 14 + 8).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`,
      )
      thread.dataset.tone = state.tone

      svg.classList.toggle(styles.knotted, t >= plan.total - TIMING.hop * 0.6)
      if (t >= finishAt) svg.dataset.stitched = 'true'
    }

    let t = 0
    let last = null
    let frame = 0
    let running = false

    if (prefersReducedMotion()) {
      draw(finishAt, Infinity)
      return () => svg.classList.remove(styles.knotted)
    }

    const tick = (now) => {
      const dt = last === null ? 16 : Math.min(now - last, 50) // no jumps after a pause
      last = now
      t += dt
      draw(t, dt)
      if (t >= finishAt) {
        running = false
        observer.disconnect()
        return
      }
      frame = requestAnimationFrame(tick)
    }

    // Sew only while the hoop is on screen
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running && t < finishAt) {
        running = true
        last = null
        frame = requestAnimationFrame(tick)
      } else if (!entry.isIntersecting && running) {
        running = false
        cancelAnimationFrame(frame)
      }
    })
    draw(0, Infinity)
    observer.observe(svg)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      svg.classList.remove(styles.knotted)
      delete svg.dataset.stitched
    }
  }, [])

  return (
    <div className={cx(styles.art, className)} style={style} aria-hidden="true">
      <svg ref={svgRef} className={styles.svg} viewBox="0 0 440 440" focusable="false">
        <defs>
          <radialGradient id="bunon-hoop-shadow">
            <stop offset="0.82" stopColor="#000" stopOpacity="0.55" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bunon-cloth" cx="0.42" cy="0.36" r="0.75">
            <stop offset="0" stopColor="#242322" />
            <stop offset="1" stopColor="#141414" />
          </radialGradient>
          <pattern id="bunon-weave" width="4" height="4" patternUnits="userSpaceOnUse">
            <path d="M0 2H4M2 0V4" stroke="#fff" strokeOpacity="0.045" strokeWidth="0.7" />
          </pattern>
          <linearGradient id="bunon-wood" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e2d2ae" />
            <stop offset="0.5" stopColor="#a98f64" />
            <stop offset="1" stopColor="#5a4a33" />
          </linearGradient>
          <linearGradient id="bunon-steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4f4f2" />
            <stop offset="1" stopColor="#8e8e8c" />
          </linearGradient>
        </defs>

        {/* Hoop and cloth */}
        <circle cx="226" cy="236" r="200" fill="url(#bunon-hoop-shadow)" />
        <circle cx="220" cy="220" r="178" fill="url(#bunon-cloth)" />
        <circle cx="220" cy="220" r="178" fill="url(#bunon-weave)" />
        <circle className={styles.border} cx="220" cy="220" r="153" />
        <circle cx="220" cy="220" r="178" fill="none" stroke="#000" strokeOpacity="0.45" strokeWidth="2" />
        <circle cx="220" cy="220" r="184" fill="none" stroke="url(#bunon-wood)" strokeWidth="11" />
        <circle cx="220" cy="220" r="189.5" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.8" />
        <circle cx="220" cy="220" r="178.6" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="0.8" />

        {/* Clamp and screw at the top of the hoop */}
        <g>
          <rect x="206" y="14" width="11" height="26" rx="2" fill="url(#bunon-wood)" />
          <rect x="223" y="14" width="11" height="26" rx="2" fill="url(#bunon-wood)" />
          <rect x="194" y="21" width="56" height="4.5" rx="2.2" fill="url(#bunon-steel)" />
          <rect x="190" y="18" width="7" height="10.5" rx="1.5" fill="url(#bunon-steel)" />
          <circle cx="254" cy="23.2" r="7.5" fill="url(#bunon-wood)" />
          <circle cx="254" cy="23.2" r="2.6" fill="#5a4a33" />
        </g>

        {/* The motif: invisible guides, and the stitches sewn along them */}
        <g className={styles.guides}>
          {LINES.map((line) => (
            <path key={line.d} d={line.d} data-guide="" />
          ))}
        </g>
        {LINES.map((line, index) => (
          <g key={line.d} className={styles.line} data-tone={line.tone}>
            <use href={`#bunon-sewn-${index}`} className={styles.sewnShadow} />
            <path id={`bunon-sewn-${index}`} className={styles.sewn} d="" data-sewn="" />
            <use href={`#bunon-sewn-${index}`} className={styles.sewnSheen} />
          </g>
        ))}

        <g className={styles.knots}>
          {KNOTS.map(([x, y], index) => (
            <g key={`${x} ${y}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <g className={styles.knot} style={{ '--i': index }}>
                <circle r="3.4" />
                <circle className={styles.knotShine} cx="-1" cy="-1.1" r="1.2" />
              </g>
            </g>
          ))}
        </g>

        {/* Needle and thread */}
        <g className={styles.needleWrap}>
          <g data-needle-shadow="" className={styles.needleShadow}>
            <path d="M0 0L-9 -1.9L-60 -2.5Q-65 -2.5 -65 0Q-65 2.5 -60 2.5L-9 1.9Z" />
          </g>
          <path data-thread="" className={styles.thread} d="" data-tone="gold" />
          <g data-needle="" transform={`translate(${REST.x} ${REST.y}) rotate(${REST.angle})`}>
            <path d="M0 0L-9 -1.9L-60 -2.5Q-65 -2.5 -65 0Q-65 2.5 -60 2.5L-9 1.9Z" fill="url(#bunon-steel)" />
            <ellipse cx={-NEEDLE_EYE} cy="0" rx="4.4" ry="0.9" fill="#1a1a1a" />
            <path d="M-10 -0.8L-59 -1.1" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.6" />
          </g>
        </g>
      </svg>
    </div>
  )
}
