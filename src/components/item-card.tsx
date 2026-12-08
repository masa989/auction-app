import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { RemainingTime } from "@/components/remaining-time";
import { ImageOff } from "lucide-react";
import type { ItemCardData } from "@/lib/items";

export function ItemCard({ item }: { item: ItemCardData }) {
  return (
    <Link
      href={`/items/${item.id}`}
      className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square bg-muted">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.title}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageOff className="size-8" />
          </div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium">
          {item.title}
        </h3>
        <p className="text-base font-bold">{formatPrice(item.current_price)}</p>
        <p className="text-xs text-muted-foreground">
          入札 {item.bid_count}件 ・ <RemainingTime endAt={item.end_at} />
        </p>
      </div>
    </Link>
  );
}
