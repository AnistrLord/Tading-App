"use client";

import { useRouter } from "next/navigation";

import { ShimmerButton, type ShimmerButtonProps } from "@/components/ui/shimmer-button";

type ShimmerLinkProps = ShimmerButtonProps & { href: string; download?: boolean };

export function ShimmerLink({ href, download, children, ...props }: ShimmerLinkProps) {
  const router = useRouter();

  return (
    <ShimmerButton
      {...props}
      onClick={(e) => {
        e.preventDefault();
        if (download) {
          const a = document.createElement("a");
          a.href = href;
          a.download = "";
          document.body.appendChild(a);
          a.click();
          a.remove();
          return;
        }
        router.push(href);
      }}
    >
      {children}
    </ShimmerButton>
  );
}
