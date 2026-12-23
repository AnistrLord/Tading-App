import type { ReactNode } from "react"

interface BlurFadeProps {
  children: ReactNode
  className?: string
  variant?: {
    hidden: { y: number }
    visible: { y: number }
  }
  duration?: number
  delay?: number
  offset?: number
  direction?: "up" | "down" | "left" | "right"
  inView?: boolean
  inViewMargin?: string
  blur?: string
}

/** Lightweight passthrough — scroll/blur motion removed for performance. */
export function BlurFade({ children, className }: BlurFadeProps) {
  if (className) {
    return <div className={className}>{children}</div>
  }
  return <>{children}</>
}
