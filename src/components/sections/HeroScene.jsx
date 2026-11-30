import { useEffect, useRef } from 'react'
import logoUrl from '@/assets/brand/bunon-logo-light.png'
import sweatshirtCalligraphy from '@/assets/hero/sweatshirt-calligraphy.webp'
import sweatshirtMotorcycle from '@/assets/hero/sweatshirt-motorcycle.webp'
import teeMotorcycle from '@/assets/hero/tee-motorcycle.webp'
import { cx } from '@/lib/cx'
import { prefersReducedMotion } from '@/lib/scroll'
import styles from './HeroScene.module.css'

/*
 * A black BUNON shopping bag. When the page opens, real pieces burst up out
 * of it and scatter above it, then hang in the air, swaying gently.
 * Scrolling drifts them apart at different speeds; on a computer they also
 * lean a little towards the mouse. Visitors who prefer reduced motion see
 * the pieces already in place, without movement.
 *
 * The scene is measured in `cqw` (1% of its width), so it scales as a whole.
 * Each piece: x, y = where its centre lands; w = width; r = final tilt (deg);
 * dx, dy, dr = how far it drifts by the time the hero has scrolled away;
 * depth = how much it follows the mouse. The photos are cut-outs of real
 * pieces (src/assets/hero/); the embroidery in them is untouched.
 */
const PIECES = [
  { src: sweatshirtMotorcycle, x: 50, y: 16, w: 48, r: 2, dx: 0, dy: -30, dr: -4, depth: 1.4 },
  { src: sweatshirtCalligraphy, x: 18, y: 37, w: 40, r: -13, dx: -9, dy: -20, dr: -9, depth: 1.0 },
  { src: teeMotorcycle, x: 83, y: 35, w: 29, r: 11, dx: 9, dy: -22, dr: 9, depth: 1.1 },
]

// Where the pieces leave the bag: the middle of its opening (cqw)
const OPENING = { x: 50, y: 56 }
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

      {/* Back of the bag: far handle, the dark inside and tissue paper */}
      <svg className={cx(styles.bag, styles.bagBack)} viewBox="0 0 340 320" focusable="false">
        <defs>
          <linearGradient id="bunon-bag-inside" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1c1c1e" />
            <stop offset="1" stopColor="#040404" />
          </linearGradient>
          <linearGradient id="bunon-tissue" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#f3ead6" />
            <stop offset="0.6" stopColor="#d9ccaf" />
            <stop offset="1" stopColor="#9d9078" />
          </linearGradient>
          <linearGradient id="bunon-tissue-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d8cbb0" />
            <stop offset="1" stopColor="#6f6656" />
          </linearGradient>
        </defs>
        <g className={styles.handleBack}>
          <path className={styles.rope} d="M140 100C132 26 228 22 220 100" />
          <path className={styles.ropeTwist} d="M140 100C132 26 228 22 220 100" />
        </g>
        <path d="M24 118L60 98H300L264 118Z" fill="url(#bunon-bag-inside)" />
        <path d="M60 98H300" stroke="#fff" strokeOpacity="0.12" strokeWidth="1" />

        {/* Tissue paper, softly crumpled, peeking out of the opening */}
        <path
          d="M56 118C58 104 64 92 74 84C80 92 86 96 95 94C102 82 112 72 124 66C130 78 138 86 150 87C158 76 168 66 180 61C186 74 194 83 206 85C214 78 224 72 237 71C238 86 245 98 256 104C261 110 264 114 266 118Z"
          fill="url(#bunon-tissue-back)"
        />
        <path
          d="M36 118C42 108 50 100 61 95C67 102 75 106 85 104C92 94 102 86 115 81C121 93 129 101 141 103C150 94 160 88 173 85C179 96 187 103 199 104C208 96 219 91 231 91C235 102 243 109 254 112L260 118Z"
          fill="url(#bunon-tissue)"
        />
        <path
          d="M61 95C67 102 75 106 85 104C92 94 102 86 115 81C121 93 129 101 141 103C150 94 160 88 173 85C179 96 187 103 199 104C208 96 219 91 231 91"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
        <path
          d="M115 81C112 92 108 104 104 116M173 85C170 96 168 106 166 116M231 91C228 100 226 108 226 116M61 95C62 104 60 110 58 117M141 103C140 108 142 113 144 117"
          fill="none"
          stroke="#7d725e"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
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
      <svg className={cx(styles.bag, styles.bagFront)} viewBox="0 0 340 320" focusable="false">
        <defs>
          <linearGradient id="bunon-bag-front" x1="0" y1="0" x2="1" y2="0.45">
            <stop offset="0" stopColor="#2b2b2e" />
            <stop offset="0.5" stopColor="#19191b" />
            <stop offset="1" stopColor="#0f0f10" />
          </linearGradient>
          <linearGradient id="bunon-bag-sheen" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.02" />
            <stop offset="0.46" stopColor="#fff" stopOpacity="0.06" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bunon-bag-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="0.7" stopColor="#000" stopOpacity="0.06" />
            <stop offset="1" stopColor="#000" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id="bunon-bag-side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0b0b0c" />
            <stop offset="1" stopColor="#1a1a1c" />
          </linearGradient>
          <linearGradient id="bunon-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f2e3b8" />
            <stop offset="0.35" stopColor="#c7a76b" />
            <stop offset="0.6" stopColor="#eedcaa" />
            <stop offset="1" stopColor="#9a7c47" />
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
          <mask id="bunon-bag-logo" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="320">
            <image href={logoUrl} x="69" y="176" width="150" height="47.5" />
          </mask>
          <clipPath id="bunon-bag-body">
            <path d="M24 118H264L282 128L300 98V288L264 300H24Z" />
          </clipPath>
        </defs>

        {/* Side gusset, folded inwards */}
        <path d="M264 118L282 128L300 98V288L264 300Z" fill="url(#bunon-bag-side)" />
        <path d="M282 128V256L264 300M282 256L300 288" fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="1.2" />
        <path d="M283.2 130V255" fill="none" stroke="#fff" strokeOpacity="0.05" strokeWidth="1" />

        {/* Front panel: soft-touch paper, turned-down top, light from the upper left */}
        <rect x="24" y="118" width="240" height="182" fill="url(#bunon-bag-front)" />
        <rect x="24" y="118" width="240" height="182" fill="url(#bunon-bag-sheen)" />
        <rect x="24" y="118" width="240" height="182" fill="url(#bunon-bag-shade)" />
        <g clipPath="url(#bunon-bag-body)">
          <rect width="340" height="320" filter="url(#bunon-paper)" opacity="0.06" />
        </g>
        <path d="M24 144H264" stroke="#000" strokeOpacity="0.5" strokeWidth="1.2" />
        <path d="M24 146.4H264" stroke="url(#bunon-gold)" strokeOpacity="0.55" strokeWidth="0.7" />
        <path d="M24.5 118.5V300" stroke="#fff" strokeOpacity="0.1" strokeWidth="1" />
        <path d="M24 118.6H264" stroke="#fff" strokeOpacity="0.18" strokeWidth="1" />

        {/* Gold foil wordmark (slightly pressed into the paper) and tagline */}
        <image href={logoUrl} x="69.6" y="177" width="150" height="47.5" opacity="0.35" style={{ filter: 'brightness(0)' }} />
        <g mask="url(#bunon-bag-logo)">
          <rect x="66" y="172" width="156" height="56" fill="url(#bunon-gold)" />
          <rect className={styles.shine} x="20" y="168" width="44" height="64" fill="url(#bunon-shine)" />
        </g>
        <text className={styles.tagline} x="144" y="252" textAnchor="middle">
          HAND EMBROIDERED
        </text>

        {/* Near handle, through gold eyelets */}
        <g className={styles.handleFront}>
          <path className={styles.rope} d="M104 130C96 40 192 36 184 130" />
          <path className={styles.ropeTwist} d="M104 130C96 40 192 36 184 130" />
        </g>
        <circle cx="104" cy="132" r="4.6" fill="#070707" stroke="url(#bunon-gold)" strokeWidth="1.8" />
        <circle cx="184" cy="132" r="4.6" fill="#070707" stroke="url(#bunon-gold)" strokeWidth="1.8" />
      </svg>
    </div>
  )
}
