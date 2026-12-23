import Image from "next/image";

export function FeatureIllustration({
  src,
  alt,
  aspect = "aspect-[16/10]",
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  aspect?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`image-frame ${aspect} ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        priority={priority}
        sizes="(max-width: 768px) 100vw, 50vw"
        className="object-cover"
      />
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/[0.04]" />
    </div>
  );
}
