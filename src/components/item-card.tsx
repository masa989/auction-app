import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { Price } from "@/components/price";
import { RemainingTime } from "@/components/remaining-time";
import type { ItemCardData } from "@/lib/items";

export function ItemCard({ item }: { item: ItemCardData }) {
  const ended = item.status === "ended";
  // 終了済み: 入札があれば「落札」、なければ「入札なし」(価格は開始価格のまま)
  const priceLabel = ended
    ? item.bid_count > 0
      ? "落札"
      : "入札なし"
    : "現在";

  return (
    <Link
      href={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded border bg-card transition-shadow hover:shadow-md"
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
        {ended && (
          <span className="absolute left-0 top-0 bg-black/70 px-2 py-0.5 text-xs font-bold text-white">
            終了
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 group-hover:underline">
          {item.title}
        </h3>
        <div className="mt-auto">
          <span className="mr-1 text-[11px] text-muted-foreground">
            {priceLabel}
          </span>
          <Price value={item.current_price} />
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>入札 {item.bid_count}</span>
          {ended ? <span>終了</span> : <RemainingTime endAt={item.end_at} />}
        </p>
      </div>
    </Link>
  );
}
