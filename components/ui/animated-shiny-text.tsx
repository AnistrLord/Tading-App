import {
  type ComponentPropsWithoutRef,
  type FC,
} from "react"

import { cn } from "@/lib/utils"

export interface AnimatedShinyTextProps extends ComponentPropsWithoutRef<"span"> {
  shimmerWidth?: number
}

/** Static brand text — continuous shiny animation removed for performance. */
export const AnimatedShinyText: FC<AnimatedShinyTextProps> = ({
  children,
  className,
  shimmerWidth,
  ...props
}) => {
  void shimmerWidth

  return (
    <span
      className={cn(
        "mx-auto max-w-md text-[#8a6a16] dark:text-[#f0d078]",
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
