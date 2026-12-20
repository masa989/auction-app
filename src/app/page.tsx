import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { Flame, Megaphone, Pin, Plus, Sparkles } from "lucide-react";
import { ItemCard } from "@/components/item-card";
import { Button } from "@/components/ui/button";
import { ITEM_CARD_SELECT, toItemCardData } from "@/lib/items";
import { getAnnouncements } from "@/lib/microcms";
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
          <Link href="/items/new">
            <Plus className="size-4" />
            出品する
          </Link>
        </Button>
      </div>

      <Suspense fallback={null}>
        <LatestAnnouncements />
      </Suspense>

      <ItemSection
        title="終了間近のオークション"
        sort="ending"
        icon={<Flame className="size-5 text-primary" />}
      />
      <ItemSection
        title="新着のオークション"
        sort="new"
        icon={<Sparkles className="size-5 text-primary" />}
      />
    </div>
  );
}

function ItemSection({
  title,
  sort,
  icon,
}: {
  title: string;
  sort: "ending" | "new";
  icon: ReactNode;
}) {
  return (
    <section className="rounded-md bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="flex items-center gap-2 border-l-4 border-primary pl-3 text-lg font-bold">
          {icon}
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
          <Link href="/items/new">
            <Plus className="size-4" />
            出品する
          </Link>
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

// 運営からの最新のお知らせ(3件。microCMS)
async function LatestAnnouncements() {
  let items;
  try {
    items = (await getAnnouncements()).slice(0, 3);
  } catch {
    return null;
  }

  if (items.length === 0) return null;

  return (
    <section className="rounded-md bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="flex items-center gap-2 border-l-4 border-primary pl-3 text-lg font-bold">
          <Megaphone className="size-5 text-primary" />
          運営からのお知らせ
        </h2>
        <Link
          href="/announcements"
          className="text-sm text-sky-700 hover:underline"
        >
          一覧を見る &gt;
        </Link>
      </div>
      <ul className="divide-y">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/announcements/${item.id}`}
              className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted/60"
            >
              {item.pinned && <Pin className="size-4 shrink-0 text-primary" />}
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
              {item.publishedAt && (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {new Date(item.publishedAt).toLocaleDateString("ja-JP", {
                    timeZone: "Asia/Tokyo",
                  })}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
