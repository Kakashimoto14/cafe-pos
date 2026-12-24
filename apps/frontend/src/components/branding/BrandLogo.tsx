import type { CSSProperties } from "react";
import cozyCafeLogo from "@/assets/brand/cozy-cafe-pos-logo.png";
import cozyMark from "@/assets/brand/cozy-mark.png";
import { cn } from "@/utils/cn";

type BrandLogoProps = {
  className?: string;
  alt?: string;
  src?: string;
};

export function BrandLogo({ className, alt = "Cafe logo", src = cozyCafeLogo }: BrandLogoProps) {
  return <img src={src} alt={alt} className={cn("h-14 w-auto object-contain", className)} />;
}

/** The cup from the logo, drawn in the current text color. */
export function BrandMark({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("brand-mark block h-9 w-9", className)} style={{ "--mark": `url(${cozyMark})` } as CSSProperties} />;
}
