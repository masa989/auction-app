"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

export function ItemGallery({
  images,
  title,
  ended = false,
}: {
  images: string[];
  title: string;
  ended?: boolean;
}) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded border bg-muted text-muted-foreground">
        <ImageOff className="size-12" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative aspect-square overflow-hidden rounded border bg-white">
        <Image
          key={images[index]}
          src={images[index]}
          alt={title}
          fill
          sizes="(min-width: 768px) 420px, 100vw"
          className="object-contain"
        />
        {ended && (
          <span className="absolute left-0 top-0 bg-black/70 px-3 py-1 text-sm font-bold text-white">
            終了
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${i + 1}枚目の画像を表示`}
              aria-current={i === index}
              className={`relative size-16 overflow-hidden rounded border-2 bg-white ${
                i === index
                  ? "border-primary"
                  : "border-transparent hover:border-muted-foreground/40"
              }`}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
