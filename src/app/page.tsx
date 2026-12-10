import { Suspense } from "react";
import Link from "next/link";
import { ItemCard } from "@/components/item-card";
import { Button } from "@/components/ui/button";
import { ITEM_CARD_SELECT, toItemCardData } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-col items-start justify-between gap-3 rounded-md border border-primary/30 bg-accent p-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-bold text-accent-foreground">
            ほしいものが見つかる。出品もかんたん。
          </p>
          <p className="text-sm text-muted-foreground">
            気になる商品に入札して、落札を目指しましょう。
          </p>
        </div>
        <Button asChild className="font-bold">
          <Link href="/items/new">出品する</Link>
        </Button>
      </div>

      <ItemSection title="終了間近のオークション" sort="ending" />
      <ItemSection title="新着のオークション" sort="new" />
    </div>
  );
}

function ItemSection({
  title,
  sort,
}: {
  title: string;
  sort: "ending" | "new";
}) {
  return (
    <section className="rounded-md bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="border-l-4 border-primary pl-3 text-lg font-bold">
          {title}
        </h2>
        <Link
          href={sort === "ending" ? "/items?sort=ending" : "/items"}
          className="text-sm text-sky-700 hover:underline"
        >
          もっと見る &gt;
        </Link>
      </div>
      <div className="p-4">
        <Suspense fallback={<GridSkeleton />}>
          <ItemList sort={sort} />
        </Suspense>
      </div>
    </section>
  );
}

function GridSkeleton() {
  return (
    <div className={GRID}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded bg-muted" />
      ))}
    </div>
  );
}

async function ItemList({ sort }: { sort: "ending" | "new" }) {
  const supabase = await createClient();

  // 開催中の商品だけを表示する(終了判定は毎分の終了処理で status に反映される)
  const base = supabase
    .from("items")
    .select(ITEM_CARD_SELECT)
    .eq("status", "active");

  const { data, error } =
    sort === "ending"
      ? await base.order("end_at", { ascending: true }).limit(8)
      : await base.order("created_at", { ascending: false }).limit(8);

  if (error) {
    return (
      <p className="text-sm text-destructive">
        商品を読み込めませんでした。時間をおいて再度お試しください。
      </p>
    );
  }

  if (!data?.length) {
    return (
      <div className="rounded border border-dashed p-8 text-center">
        <p className="text-sm text-muted-foreground">
          まだ出品がありません。最初の出品者になりましょう。
        </p>
        <Button asChild size="sm" className="mt-4">
          <Link href="/items/new">出品する</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={GRID}>
      {data.map((row) => (
        <ItemCard key={row.id} item={toItemCardData(row)} />
      ))}
    </div>
  );
}
