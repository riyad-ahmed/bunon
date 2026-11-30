import { useEffect, useRef, useState } from 'react'
import Button from '@/components/ui/Button'
import CloseButton from '@/components/ui/CloseButton'
import Dialog from '@/components/ui/Dialog'
import RichText from '@/components/ui/RichText'
import { thankYou } from '@/content/copy'
import styles from './ThankYouDialog.module.css'

// How long the popup stays open on its own (the gold thread at the bottom runs out with it)
const AUTO_CLOSE_MS = 7000

/**
 * Shown after the contact form has sent a message: a stitched tick, a
 * thank-you with the visitor's name, and where we'll reply. It closes by
 * itself after a few seconds (paused while the mouse is over it), or with
 * the button, ×, Escape or a click outside.
 */
export default function ThankYouDialog({ open, name = '', email = '', onClose, onClosed }) {
  const [paused, setPaused] = useState(false)
  const remainingRef = useRef(AUTO_CLOSE_MS)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // A fresh countdown each time it opens
  useEffect(() => {
    if (open) remainingRef.current = AUTO_CLOSE_MS
  }, [open])

  useEffect(() => {
    if (!open || paused) return undefined
    const started = performance.now()
    const timer = setTimeout(() => onCloseRef.current(), remainingRef.current)
    return () => {
      clearTimeout(timer)
      remainingRef.current = Math.max(0, remainingRef.current - (performance.now() - started))
    }
  }, [open, paused])

  const firstName = name.trim().split(/\s+/)[0].replace(/\*/g, '')
  const title = firstName ? thankYou.title.replace('{name}', firstName) : thankYou.titleNoName
  const [before, after] = thankYou.text.split('{email}')

  return (
    <Dialog
      open={open}
      onClose={onClose}
      onClosed={() => {
        setPaused(false)
        onClosed?.()
      }}
      variant="popup"
      labelledBy="thank-you-title"
    >
      <section
        className={styles.panel}
        data-paused={paused || undefined}
        style={{ '--auto-close': `${AUTO_CLOSE_MS}ms` }}
        aria-describedby="thank-you-text"
        onPointerEnter={(event) => event.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setPaused(false)}
      >
        <svg className={styles.mark} viewBox="0 0 80 80" aria-hidden="true" focusable="false">
          <defs>
            <mask id="thank-you-sew" maskUnits="userSpaceOnUse" x="0" y="0" width="80" height="80">
              <circle className={styles.sewCircle} cx="40" cy="40" r="33" pathLength="1" />
              <path className={styles.sewTick} d="M25 41L35.5 51.5L56 30" pathLength="1" />
            </mask>
          </defs>
          <g mask="url(#thank-you-sew)">
            <circle className={styles.stitch} cx="40" cy="40" r="33" />
            <path className={styles.stitch} d="M25 41L35.5 51.5L56 30" />
          </g>
        </svg>

        <p className={styles.eyebrow}>{thankYou.eyebrow}</p>
        <h2 id="thank-you-title" className={styles.title}>
          <RichText text={title} />
        </h2>
        <p id="thank-you-text" className={styles.text}>
          {email ? (
            <>
              {before}
              <span className={styles.email}>{email}</span>
              {after}
            </>
          ) : (
            thankYou.textNoEmail
          )}
        </p>
        <p className={styles.sign}>{thankYou.sign}</p>

        {/* First thing to focus when the popup opens (the dialog focuses it) */}
        <Button className={styles.action} onClick={onClose}>
          {thankYou.action}
        </Button>
        <CloseButton className={styles.close} label="Close" onClick={onClose} />

        {/* The thread that runs out as the popup closes itself */}
        <span className={styles.timer} aria-hidden="true" />
      </section>
    </Dialog>
  )
}
