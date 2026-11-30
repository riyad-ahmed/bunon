import { useEffect, useRef } from 'react'
import logoUrl from '@/assets/brand/bunon-logo-light.png'
import hoodieGreen from '@/assets/hero/hoodie-green.svg'
import hoodieMaroon from '@/assets/hero/hoodie-maroon.svg'
import sweatshirtCharcoal from '@/assets/hero/sweatshirt-charcoal.svg'
import sweatshirtCream from '@/assets/hero/sweatshirt-cream.svg'
import tshirtSand from '@/assets/hero/tshirt-sand.svg'
import { cx } from '@/lib/cx'
import { prefersReducedMotion } from '@/lib/scroll'
import styles from './HeroScene.module.css'

/*
 * A black BUNON shopping bag. When the page opens, pieces burst up out of it
 * and scatter around it, then hang in the air, swaying gently. Scrolling
 * drifts them apart at different speeds; on a computer they also lean a
 * little towards the mouse. Visitors who prefer reduced motion see the
 * pieces already in place, without movement.
 *
 * The scene is measured in `cqw` (1% of its width), so it scales as a whole.
 * Each piece: x, y = where its centre lands; w = width; r = final tilt (deg);
 * dx, dy, dr = how far it drifts by the time the hero has scrolled away;
 * depth = how much it follows the mouse.
 */
const PIECES = [
  { src: hoodieGreen, x: 22, y: 26, w: 34, r: -15, dx: -8, dy: -24, dr: -10, depth: 1.2 },
  { src: sweatshirtCream, x: 78, y: 24, w: 34, r: 13, dx: 8, dy: -28, dr: 10, depth: 1.0 },
  { src: tshirtSand, x: 50, y: 14, w: 27, r: 3, dx: 0, dy: -34, dr: -5, depth: 1.5 },
  { src: hoodieMaroon, x: 11, y: 64, w: 26, r: -28, dx: -10, dy: -12, dr: -14, depth: 0.8 },
  { src: sweatshirtCharcoal, x: 89, y: 66, w: 26, r: 26, dx: 10, dy: -14, dr: 14, depth: 0.9 },
]

// Where the pieces leave the bag: the middle of its opening (cqw)
const OPENING = { x: 50, y: 52 }
// The burst starts this long after the page opens, once the bag has landed
const BURST_AT = 950
const IMAGE_WAIT = 4000

export default function HeroScene({ className, style }) {
  const sceneRef = useRef(null)

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return undefined
    const opened = performance.now()
    let cancelled = false

    // Start the burst once every piece has loaded (or after a few seconds anyway)
    const images = [...scene.querySelectorAll('img')]
    const loaded = Promise.all(images.map((img) => img.decode().catch(() => {})))
    const timeout = new Promise((resolve) => setTimeout(resolve, IMAGE_WAIT))
    Promise.race([loaded, timeout]).then(() => {
      if (cancelled) return
      const wait = Math.max(0, BURST_AT - (performance.now() - opened))
      scene.style.setProperty('--start', `${Math.round(wait)}ms`)
      scene.dataset.ready = 'true'
    })

    if (prefersReducedMotion()) {
      return () => {
        cancelled = true
      }
    }

    // Scroll: 0 at the top of the page, 1 once the hero has scrolled away
    const hero = scene.closest('section') ?? document.body
    let frame = 0
    let pointer = null
    const update = () => {
      frame = 0
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)))
      scene.style.setProperty('--p', p.toFixed(4))
      if (pointer) {
        scene.style.setProperty('--mx', pointer.x.toFixed(3))
        scene.style.setProperty('--my', pointer.y.toFixed(3))
      }
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onPointer = (event) => {
      pointer = { x: (event.clientX / window.innerWidth) * 2 - 1, y: (event.clientY / window.innerHeight) * 2 - 1 }
      request()
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    window.addEventListener('scroll', request, { passive: true })
    if (finePointer) window.addEventListener('pointermove', onPointer, { passive: true })
    update()

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [])

  return (
    <div ref={sceneRef} className={cx(styles.scene, className)} style={style} aria-hidden="true">
      <div className={styles.floor} />

      {/* Back of the bag: its far handle and the dark inside */}
      <svg className={cx(styles.bag, styles.bagBack)} viewBox="0 0 300 400" focusable="false">
        <defs>
          <linearGradient id="bunon-bag-inside" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#202022" />
            <stop offset="1" stopColor="#050505" />
          </linearGradient>
        </defs>
        <g className={styles.handleBack}>
          <path className={styles.rope} d="M134 104C128 22 216 18 212 102" />
          <path className={styles.ropeTwist} d="M134 104C128 22 216 18 212 102" />
        </g>
        <path d="M40 124L70 100H268L236 124Z" fill="url(#bunon-bag-inside)" />
        <path d="M70 100H268" stroke="#fff" strokeOpacity="0.1" strokeWidth="1" />
      </svg>

      {PIECES.map((piece, index) => (
        <div
          key={piece.src}
          className={styles.slot}
          style={{
            '--i': index,
            '--x': piece.x,
            '--y': piece.y,
            '--w': piece.w,
            '--r': piece.r,
            '--fx': OPENING.x - piece.x,
            '--fy': OPENING.y - piece.y,
            '--dx': piece.dx,
            '--dy': piece.dy,
            '--dr': piece.dr,
            '--depth': piece.depth,
          }}
        >
          <div className={styles.fly}>
            <div className={styles.sway}>
              <img src={piece.src} alt="" draggable="false" decoding="async" />
            </div>
          </div>
        </div>
      ))}

      {/* Front of the bag: side gusset, front panel, gold foil logo, near handle */}
      <svg className={cx(styles.bag, styles.bagFront)} viewBox="0 0 300 400" focusable="false">
        <defs>
          <linearGradient id="bunon-bag-front" x1="0" y1="0" x2="1" y2="0.35">
            <stop offset="0" stopColor="#2a2a2d" />
            <stop offset="0.55" stopColor="#1a1a1c" />
            <stop offset="1" stopColor="#111112" />
          </linearGradient>
          <linearGradient id="bunon-bag-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="0.75" stopColor="#000" stopOpacity="0.08" />
            <stop offset="1" stopColor="#000" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="bunon-bag-sheen" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0" stopColor="#fff" stopOpacity="0.09" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.02" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.05" />
            <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bunon-bag-side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0c0c0d" />
            <stop offset="1" stopColor="#19191b" />
          </linearGradient>
          <linearGradient id="bunon-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f0e0b4" />
            <stop offset="0.35" stopColor="#c6a66a" />
            <stop offset="0.6" stopColor="#ecd9a8" />
            <stop offset="1" stopColor="#9b7d48" />
          </linearGradient>
          <linearGradient id="bunon-shine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="bunon-paper" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="4" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.4 1.1" />
          </filter>
          <mask id="bunon-bag-logo" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="400">
            <image href={logoUrl} x="80" y="214" width="116" height="36.7" />
          </mask>
          <clipPath id="bunon-bag-body">
            <path d="M40 124H236L250 136L268 100V372L236 388H40Z" />
          </clipPath>
        </defs>

        {/* Side gusset, folded inwards */}
        <path d="M236 124L250 136L268 100V372L236 388Z" fill="url(#bunon-bag-side)" />
        <path d="M250 136V334L236 388M250 334L268 372" fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="1.2" />
        <path d="M251.2 138V333" fill="none" stroke="#fff" strokeOpacity="0.05" strokeWidth="1" />

        {/* Front panel: paper, turned-down top, light from the upper left */}
        <rect x="40" y="124" width="196" height="264" fill="url(#bunon-bag-front)" />
        <rect x="40" y="124" width="196" height="264" fill="url(#bunon-bag-sheen)" />
        <rect x="40" y="124" width="196" height="264" fill="url(#bunon-bag-shade)" />
        <g clipPath="url(#bunon-bag-body)">
          <rect width="300" height="400" filter="url(#bunon-paper)" opacity="0.07" />
        </g>
        <path d="M40 152H236" stroke="#000" strokeOpacity="0.45" strokeWidth="1.2" />
        <path d="M40 153.4H236" stroke="#fff" strokeOpacity="0.06" strokeWidth="1" />
        <path d="M40.5 124.5V388" stroke="#fff" strokeOpacity="0.1" strokeWidth="1" />
        <path d="M40 124.6H236" stroke="#fff" strokeOpacity="0.16" strokeWidth="1" />

        {/* Gold foil wordmark and tagline */}
        <g mask="url(#bunon-bag-logo)">
          <rect x="76" y="210" width="124" height="44" fill="url(#bunon-gold)" />
          <rect className={styles.shine} x="40" y="206" width="40" height="52" fill="url(#bunon-shine)" />
        </g>
        <text className={styles.tagline} x="138" y="278" textAnchor="middle">
          HAND EMBROIDERED
        </text>

        {/* Near handle, through gold eyelets */}
        <g className={styles.handleFront}>
          <path className={styles.rope} d="M98 134C90 30 186 26 178 134" />
          <path className={styles.ropeTwist} d="M98 134C90 30 186 26 178 134" />
        </g>
        <circle cx="98" cy="136" r="4.4" fill="#070707" stroke="url(#bunon-gold)" strokeWidth="1.7" />
        <circle cx="178" cy="136" r="4.4" fill="#070707" stroke="url(#bunon-gold)" strokeWidth="1.7" />
      </svg>
    </div>
  )
}
