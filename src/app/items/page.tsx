import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { ItemCard } from "@/components/item-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ITEM_CARD_SELECT, toItemCardData } from "@/lib/items";
import {
  itemsHref,
  keywordsOf,
  PAGE_SIZE,
  parseItemSearch,
  SORT_OPTIONS,
  type ItemSearch,
  type ListStatus,
} from "@/lib/item-search";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "商品一覧",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Category = { id: number; name: string };

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4";
const STATUS_TABS: { value: ListStatus; label: string }[] = [
  { value: "active", label: "開催中" },
  { value: "ended", label: "終了したオークション" },
];

// 終了したオークションでは「終了が近い順」の意味が変わるので、表示名を切り替える
function sortLabel(value: string, status: ListStatus) {
  if (value === "ending" && status === "ended") return "終了が新しい順";
  return SORT_OPTIONS.find((option) => option.value === value)?.label ?? "";
}

const FIELD_CLASS =
  "border-input focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px]";

export default function ItemsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Suspense fallback={<ListSkeleton />}>
        <ItemsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <div className="h-72 animate-pulse rounded-md bg-card" />
      <div className={GRID}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded bg-card" />
        ))}
      </div>
    </div>
  );
}

async function ItemsContent({ searchParams }: { searchParams: SearchParams }) {
  const search = parseItemSearch(await searchParams);
  const supabase = await createClient();

  // 開催中の商品から、条件に合うものを探す
  let query = supabase
    .from("items")
    .select(ITEM_CARD_SELECT, { count: "exact" })
    .eq("status", search.status);

  // キーワードは、全部の単語が「商品名か説明」に含まれるものを探す
  for (const word of keywordsOf(search.q)) {
    query = query.or(
      `title.ilike."*${word}*",description.ilike."*${word}*"`,
    );
  }
  if (search.category !== null) query = query.eq("category_id", search.category);
  if (search.min !== null) query = query.gte("current_price", search.min);
  if (search.max !== null) query = query.lte("current_price", search.max);

  switch (search.sort) {
    case "ending":
      // 開催中は終了が近い順、終了済みは終了が新しい順
      query = query.order("end_at", { ascending: search.status === "active" });
      break;
    case "price_asc":
      query = query.order("current_price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("current_price", { ascending: false });
      break;
    case "bids":
      query = query.order("bid_count", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  // 同じ並び順の商品があっても、ページをまたいで順番がぶれないようにする
  const from = (search.page - 1) * PAGE_SIZE;
  const [{ data, count, error }, { data: categories }] = await Promise.all([
    query.order("id").range(from, from + PAGE_SIZE - 1),
    supabase.from("categories").select("id, name").order("id"),
  ]);

  const categoryList: Category[] = categories ?? [];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const categoryName = categoryList.find((c) => c.id === search.category)?.name;

  const heading = search.q
    ? `「${search.q}」の検索結果`
    : (categoryName ?? "すべての商品");

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <aside>
        <FilterForm
          key={itemsHref(search)}
          search={search}
          categories={categoryList}
        />
      </aside>

      <section className="min-w-0 space-y-4">
        <div className="rounded-md bg-card p-4 shadow-sm">
          <nav aria-label="表示する商品" className="-mx-4 -mt-4 mb-4 flex border-b">
            {STATUS_TABS.map((tab) =>
              tab.value === search.status ? (
                <span
                  key={tab.value}
                  aria-current="page"
                  className="border-b-2 border-primary px-4 py-3 text-sm font-bold text-primary"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {tab.value === "active" ? (
                      <Clock className="size-4" />
                    ) : (
                      <Flag className="size-4" />
                    )}
                    {tab.label}
                  </span>
                </span>
              ) : (
                <Link
                  key={tab.value}
                  href={itemsHref(search, { status: tab.value, page: 1 })}
                  className="px-4 py-3 text-sm text-muted-foreground hover:text-foreground"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {tab.value === "active" ? (
                      <Clock className="size-4" />
                    ) : (
                      <Flag className="size-4" />
                    )}
                    {tab.label}
                  </span>
                </Link>
              ),
            )}
          </nav>
          <h1 className="border-l-4 border-primary pl-3 text-lg font-bold">
            {heading}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {search.q && categoryName ? `${categoryName} / ` : ""}
            <span className="font-bold text-foreground">
              {total.toLocaleString("ja-JP")}
            </span>
            件の商品
          </p>

          <nav
            aria-label="並び替え"
            className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-sm"
          >
            {SORT_OPTIONS.map((option) =>
              option.value === search.sort ? (
                <span
                  key={option.value}
                  aria-current="true"
                  className="border-b-2 border-primary font-bold text-primary"
                >
                  {sortLabel(option.value, search.status)}
                </span>
              ) : (
                <Link
                  key={option.value}
                  href={itemsHref(search, { sort: option.value, page: 1 })}
                  className="text-sky-700 hover:underline"
                >
                  {sortLabel(option.value, search.status)}
                </Link>
              ),
            )}
          </nav>
        </div>

        {error ? (
          <p className="rounded-md bg-card p-6 text-sm text-destructive shadow-sm">
            商品を読み込めませんでした。時間をおいて再度お試しください。
          </p>
        ) : !data?.length ? (
          <div className="rounded-md bg-card p-8 text-center shadow-sm">
            <p className="text-sm text-muted-foreground">
              条件に合う商品が見つかりませんでした。
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href={search.page > 1 ? itemsHref(search, { page: 1 }) : "/items"}>
                {search.page > 1 ? "1ページ目に戻る" : "条件をクリアする"}
              </Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-md bg-card p-4 shadow-sm">
            <div className={GRID}>
              {data.map((row) => (
                <ItemCard key={row.id} item={toItemCardData(row)} />
              ))}
            </div>
          </div>
        )}

        <Pagination search={search} totalPages={totalPages} />
      </section>
    </div>
  );
}

function FilterForm({
  search,
  categories,
}: {
  search: ItemSearch;
  categories: Category[];
}) {
  return (
    <form
      action="/items"
      className="space-y-4 rounded-md bg-card p-4 shadow-sm"
    >
      <h2 className="flex items-center gap-2 border-l-4 border-primary pl-3 font-bold">
        <SlidersHorizontal className="size-4" />
        絞り込み
      </h2>
      <input type="hidden" name="sort" value={search.sort} />
      <input type="hidden" name="status" value={search.status} />

      <div className="space-y-1.5">
        <Label htmlFor="filter-q">キーワード</Label>
        <Input
          id="filter-q"
          name="q"
          defaultValue={search.q}
          maxLength={100}
          placeholder="商品名・説明"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-category">カテゴリ</Label>
        <select
          id="filter-category"
          name="category"
          defaultValue={search.category === null ? "" : String(search.category)}
          className={FIELD_CLASS}
        >
          <option value="">すべて</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-min">現在価格(円)</Label>
        <div className="flex items-center gap-2">
          <Input
            id="filter-min"
            name="min"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="下限"
            defaultValue={search.min ?? ""}
          />
          <span className="text-muted-foreground">〜</span>
          <Input
            name="max"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="上限"
            aria-label="現在価格の上限"
            defaultValue={search.max ?? ""}
          />
        </div>
      </div>

      <Button type="submit" className="w-full font-bold">
        <Search className="size-4" />
        この条件で探す
      </Button>
      <Link
        href="/items"
        className="flex items-center justify-center gap-1.5 text-sm text-sky-700 hover:underline"
      >
        <RotateCcw className="size-3.5" />
        条件をクリア
      </Link>
    </form>
  );
}

function Pagination({
  search,
  totalPages,
}: {
  search: ItemSearch;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  // 現在のページの前後を含めて、最大5ページ分の番号を出す
  const start = Math.max(1, Math.min(search.page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  const base =
    "flex h-9 min-w-9 items-center justify-center gap-1 rounded border px-3 text-sm";

  return (
    <nav
      aria-label="ページ送り"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      {search.page > 1 && (
        <Link
          href={itemsHref(search, { page: search.page - 1 })}
          className={`${base} bg-card hover:bg-muted`}
        >
          <ChevronLeft className="size-4" />
          前へ
        </Link>
      )}
      {pages.map((page) =>
        page === search.page ? (
          <span
            key={page}
            aria-current="page"
            className={`${base} border-primary bg-primary font-bold text-primary-foreground`}
          >
            {page}
          </span>
        ) : (
          <Link
            key={page}
            href={itemsHref(search, { page })}
            className={`${base} bg-card hover:bg-muted`}
          >
            {page}
          </Link>
        ),
      )}
      {search.page < totalPages && (
        <Link
          href={itemsHref(search, { page: search.page + 1 })}
          className={`${base} bg-card hover:bg-muted`}
        >
          次へ
          <ChevronRight className="size-4" />
        </Link>
      )}
    </nav>
  );
}
