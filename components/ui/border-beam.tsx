interface BorderBeamProps {
  size?: number
  duration?: number
  delay?: number
  colorFrom?: string
  colorTo?: string
  transition?: unknown
  className?: string
  style?: React.CSSProperties
  reverse?: boolean
  initialOffset?: number
  borderWidth?: number
}

/** No-op — continuous border beam animation removed for performance. */
export function BorderBeam(_props: BorderBeamProps) {
  return null
}
