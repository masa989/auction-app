import { Suspense } from "react";
import Link from "next/link";
import { ItemCard } from "@/components/item-card";
import { Button } from "@/components/ui/button";
import { ITEM_CARD_SELECT, toItemCardData } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

const GRID = "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      <Suspense fallback={<div className="h-9 animate-pulse rounded-full bg-muted" />}>
        <CategoryList />
      </Suspense>

      <ItemSection title="終了間近" sort="ending" />
      <ItemSection title="新着" sort="new" />
    </div>
  );
}

async function CategoryList() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name")
    .order("id");

  if (!data?.length) return null;

  return (
    <nav aria-label="カテゴリ" className="flex flex-wrap gap-2">
      {data.map((category) => (
        <Button
          key={category.id}
          asChild
          variant="outline"
          size="sm"
          className="rounded-full"
        >
          <Link href={`/items?category=${category.id}`}>{category.name}</Link>
        </Button>
      ))}
    </nav>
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
    <section className="space-y-4">
      <div className="flex items-end justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        <Link
          href={sort === "ending" ? "/items?sort=ending" : "/items"}
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          もっと見る
        </Link>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <ItemList sort={sort} />
      </Suspense>
    </section>
  );
}

function GridSkeleton() {
  return (
    <div className={GRID}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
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
      <div className="rounded-xl border border-dashed p-8 text-center">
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
