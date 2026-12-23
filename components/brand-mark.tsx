import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * The Trade India logo. Decorative everywhere it is used - each call site pairs
 * it with the wordmark or an aria-label - so the alt text stays empty.
 */
export function BrandMark({
  size = 36,
  className,
  priority = false,
}: {
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/brand/logo-mark.png"
      alt=""
      width={size}
      height={size}
      priority={priority}
      className={cn("rounded-md object-cover", className)}
    />
  );
}
