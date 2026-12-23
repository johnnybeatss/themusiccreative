import Image from "next/image";

// A flyer at its own shape. Callers set one side; the other follows the file.
export default function Flyer({ src, alt = "", className = "", eager }: { src: string; alt?: string; className?: string; eager?: boolean }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={720}
      height={900}
      sizes="(min-width: 768px) 420px, 80vw"
      loading={eager ? "eager" : "lazy"}
      // The optimizer only knows our own files and the event photo bucket.
      unoptimized={!src.startsWith("/") && !src.includes("/content-photos/")}
      draggable={false}
      className={className}
    />
  );
}
