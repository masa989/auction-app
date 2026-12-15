import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { BidForm } from "@/components/bid-form";
import { Countdown } from "@/components/countdown";
import { ItemCard } from "@/components/item-card";
import { ItemGallery } from "@/components/item-gallery";
import { LiveItemUpdates } from "@/components/live-item-updates";
import { Price } from "@/components/price";
import { RelistButton } from "@/components/relist-button";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatPrice, maskName } from "@/lib/format";
import {
  getItemImageUrl,
  ITEM_CARD_SELECT,
  toItemCardData,
  type ItemCardData,
} from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Suspense fallback={<DetailSkeleton />}>
        <ItemDetail params={params} />
      </Suspense>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-4 w-48 animate-pulse rounded bg-card" />
      <div className="h-[480px] animate-pulse rounded-md bg-card" />
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-b py-2 text-sm">
      <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

async function ItemDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();

  const { data: item } = await supabase
    .from("items")
    .select("*, item_images(path, position), categories(name)")
    .eq("id", id)
    .maybeSingle();

  if (!item) notFound();

  const [{ data: bidRows }, { data: userData }] = await Promise.all([
    supabase
      .from("bids")
      .select("id, amount, created_at, bidder_id")
      .eq("item_id", id)
      .order("amount", { ascending: false })
      .limit(20),
    supabase.auth.getUser(),
  ]);

  const bids = bidRows ?? [];
  const viewerId = userData.user?.id ?? null;

  // 落札された商品には、出品者と落札者だけが見られる取引ページがある(本人以外には返らない)
  const { data: trade } =
    item.status === "ended" && item.winner_id
      ? await supabase
          .from("transactions")
          .select("id")
          .eq("item_id", id)
          .maybeSingle()
      : { data: null };

  // 表示に使う名前をまとめて取得する
  const profileIds = [
    ...new Set(
      [
        item.seller_id,
        item.winner_id,
        ...bids.map((bid) => bid.bidder_id),
      ].filter((value): value is string => Boolean(value)),
    ),
  ];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", profileIds);
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

  const images = [...item.item_images]
    .sort((a, b) => a.position - b.position)
    .map((image) => getItemImageUrl(image.path));

  const isSeller = viewerId === item.seller_id;
  const isHighestBidder =
    viewerId !== null && item.highest_bidder_id === viewerId;
  const iWon = viewerId !== null && item.winner_id === viewerId;
  const ended = item.status === "ended";
  const minBid =
    item.bid_count === 0
      ? item.start_price
      : item.current_price + item.bid_increment;

  function bidderLabel(bidderId: string) {
    if (bidderId === viewerId) return "あなた";
    return maskName(names.get(bidderId) ?? "ユーザー");
  }

  let bidPanel: ReactNode;
  if (ended) {
    const moreHref = item.category_id
      ? `/items?category=${item.category_id}`
      : "/items";
    bidPanel = (
      <div className="space-y-3 text-sm">
        {item.winner_id ? (
          <>
            <p className="text-base font-bold">
              {iWon
                ? "おめでとうございます!あなたが落札しました"
                : isSeller
                  ? "この商品は落札されました"
                  : "このオークションは落札されて終了しました"}
            </p>
            <p>
              <span className="mr-1 text-muted-foreground">落札価格</span>
              <Price value={item.current_price} />
            </p>
            <p className="text-muted-foreground">
              落札者: {bidderLabel(item.winner_id)}
            </p>
          </>
        ) : (
          <>
            <p className="text-base font-bold">入札なしで終了しました</p>
            <p className="text-muted-foreground">
              この商品に入札した人はいませんでした。
            </p>
          </>
        )}
        {trade && (
          <Button asChild size="sm" className="font-bold">
            <Link href={`/transactions/${trade.id}`}>取引ページへ進む</Link>
          </Button>
        )}
        <Button asChild variant="outline" size="sm">
          <Link href={moreHref}>同じカテゴリの開催中の商品を見る</Link>
        </Button>
        {isSeller &&
          !item.winner_id &&
          (item.relisted_to ? (
            <p>
              <Link
                href={`/items/${item.relisted_to}`}
                className="text-sky-700 hover:underline"
              >
                再出品された商品を見る
              </Link>
            </p>
          ) : (
            <RelistButton itemId={item.id} />
          ))}
      </div>
    );
  } else if (isSeller) {
    bidPanel = (
      <div className="space-y-3 text-sm">
        <p>あなたが出品した商品です。自分の商品には入札できません。</p>
        <Button asChild variant="outline" size="sm">
          <Link href={`/items/${item.id}/edit`}>説明文を追記する</Link>
        </Button>
      </div>
    );
  } else if (!viewerId) {
    bidPanel = (
      <div className="space-y-3">
        <p className="text-sm">入札するにはログインが必要です。</p>
        <Button asChild className="h-11 w-full text-base font-bold">
          <Link href={`/login?next=${encodeURIComponent(`/items/${id}`)}`}>
            ログインして入札する
          </Link>
        </Button>
      </div>
    );
  } else if (isHighestBidder) {
    bidPanel = (
      <div className="space-y-1 text-sm">
        <p className="font-bold text-primary">
          あなたが現在の最高額入札者です
        </p>
        <p className="text-muted-foreground">
          ほかの人が入札すると、再び入札できるようになります。
        </p>
      </div>
    );
  } else {
    bidPanel = <BidForm key={minBid} itemId={item.id} minBid={minBid} />;
  }

  return (
    <div className="space-y-4">
      {/* 開催中の間だけ、入札や終了を受け取って画面を更新する */}
      {!ended && <LiveItemUpdates itemId={item.id} />}
      <nav
        aria-label="パンくずリスト"
        className="flex flex-wrap items-center gap-1 text-xs"
      >
        <Link href="/" className="text-sky-700 hover:underline">
          トップ
        </Link>
        {item.categories && (
          <>
            <span className="text-muted-foreground">&gt;</span>
            <Link
              href={`/items?category=${item.category_id}`}
              className="text-sky-700 hover:underline"
            >
              {item.categories.name}
            </Link>
          </>
        )}
        <span className="text-muted-foreground">&gt;</span>
        <span className="line-clamp-1 text-muted-foreground">{item.title}</span>
      </nav>

      <section className="rounded-md bg-card p-4 shadow-sm md:p-6">
        {ended && (
          <p className="mb-3 inline-block rounded bg-black/75 px-3 py-1 text-sm font-bold text-white">
            終了したオークション
          </p>
        )}
        <h1 className="mb-4 text-xl font-bold leading-snug md:text-2xl">
          {item.title}
        </h1>

        <div className="grid gap-6 md:grid-cols-[minmax(0,420px)_1fr]">
          <ItemGallery images={images} title={item.title} ended={ended} />

          <div className="space-y-4">
            <dl className="border-t">
              <Row
                label={
                  ended
                    ? item.winner_id
                      ? "落札価格"
                      : "最終価格"
                    : "現在価格"
                }
              >
                <Price value={item.current_price} size="lg" />
                {item.bid_count === 0 && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    (入札なし)
                  </span>
                )}
              </Row>
              <Row label="入札件数">{item.bid_count}件</Row>
              {!ended && (
                <Row label="残り時間">
                  <Countdown endAt={item.end_at} />
                </Row>
              )}
              <Row label="終了日時">{formatDateTime(item.end_at)}</Row>
              <Row label="開始価格">{formatPrice(item.start_price)}</Row>
              <Row label="入札単位">{formatPrice(item.bid_increment)}</Row>
              <Row label="出品者">
                {names.get(item.seller_id) ?? "ユーザー"}
              </Row>
            </dl>

            <div
              className={
                ended
                  ? iWon
                    ? "rounded-md border-2 border-primary bg-accent p-4"
                    : "rounded-md border bg-muted/60 p-4"
                  : "rounded-md border-2 border-primary/30 bg-accent/40 p-4"
              }
            >
              {bidPanel}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-md bg-card shadow-sm">
        <h2 className="border-b px-4 py-3 text-lg font-bold">
          <span className="border-l-4 border-primary pl-3">商品の説明</span>
        </h2>
        <p className="whitespace-pre-wrap break-words p-4 text-sm leading-7">
          {item.description || "商品の説明はありません。"}
        </p>
      </section>

      <details className="group rounded-md bg-card shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">
          <span className="border-l-4 border-primary pl-3">
            入札履歴({item.bid_count}件)
          </span>
          <ChevronRight className="size-5 text-muted-foreground transition-transform group-open:rotate-90" />
        </summary>
        <div className="border-t p-4">
          {bids.length === 0 ? (
            <p className="text-sm text-muted-foreground">まだ入札はありません。</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4 font-normal">入札者</th>
                    <th className="py-2 pr-4 font-normal">入札額</th>
                    <th className="py-2 font-normal">入札日時</th>
                  </tr>
                </thead>
                <tbody>
                  {bids.map((bid, index) => (
                    <tr key={bid.id} className="border-b last:border-0">
                      <td className="py-2 pr-4">
                        {bidderLabel(bid.bidder_id)}
                        {index === 0 && (
                          <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                            最高額
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-4 font-bold">
                        {formatPrice(bid.amount)}
                      </td>
                      <td className="py-2 text-muted-foreground">
                        {formatDateTime(bid.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </details>

      <Suspense
        fallback={<div className="h-64 animate-pulse rounded-md bg-card" />}
      >
        <RelatedItems itemId={item.id} categoryId={item.category_id} />
      </Suspense>
    </div>
  );
}

// 関連商品: 同じカテゴリの開催中の商品(終了が近い順)。足りなければ新着で補う
async function RelatedItems({
  itemId,
  categoryId,
}: {
  itemId: string;
  categoryId: number | null;
}) {
  const supabase = await createClient();
  const LIMIT = 4;

  let related: ItemCardData[] = [];

  if (categoryId !== null) {
    const { data } = await supabase
      .from("items")
      .select(ITEM_CARD_SELECT)
      .eq("status", "active")
      .eq("category_id", categoryId)
      .neq("id", itemId)
      .order("end_at", { ascending: true })
      .limit(LIMIT);
    related = (data ?? []).map((row) => toItemCardData(row));
  }

  if (related.length < LIMIT) {
    const excluded = [itemId, ...related.map((item) => item.id)];
    const { data } = await supabase
      .from("items")
      .select(ITEM_CARD_SELECT)
      .eq("status", "active")
      .not("id", "in", `(${excluded.join(",")})`)
      .order("created_at", { ascending: false })
      .limit(LIMIT - related.length);
    related = [...related, ...(data ?? []).map((row) => toItemCardData(row))];
  }

  if (related.length === 0) return null;

  return (
    <section className="rounded-md bg-card shadow-sm">
      <h2 className="border-b px-4 py-3 text-lg font-bold">
        <span className="border-l-4 border-primary pl-3">関連商品</span>
      </h2>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        {related.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
