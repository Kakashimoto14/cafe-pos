import { useState } from "react";
import { ProductArt } from "@/components/products/ProductArt";
import { cn } from "@/utils/cn";

type ProductImageProps = {
  src?: string;
  alt: string;
  className?: string;
};

export function ProductImage({ src, alt, className }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div className={cn("grid place-items-center overflow-hidden bg-tint text-ink", className)}>
        <ProductArt name={alt} className="h-[72%] max-h-32 w-auto" />
      </div>
    );
  }

  return <img src={src} alt={alt} onError={() => setFailedSrc(src)} className={cn("object-cover", className)} loading="lazy" />;
}
