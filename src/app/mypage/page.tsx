import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Gavel,
  Handshake,
  ImageOff,
  PackageCheck,
  Pencil,
  Settings,
  Store,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { DeleteItemButton } from "@/components/delete-item-button";
import { Price } from "@/components/price";
import { RelistButton } from "@/components/relist-button";
import { RemainingTime } from "@/components/remaining-time";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime, formatPrice, maskName } from "@/lib/format";
import { toItemCardData, type ItemCardData } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";
import { updateDisplayName } from "./actions";

export const metadata: Metadata = {
  title: "マイページ",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TABS = [
  { value: "bidding", label: "入札中" },
  { value: "won", label: "落札した商品" },
  { value: "selling", label: "出品中" },
  { value: "sold", label: "出品終了" },
  { value: "trades", label: "取引" },
  { value: "profile", label: "設定" },
] as const;

type TabKey = (typeof TABS)[number]["value"];

const TAB_ICONS: Record<TabKey, LucideIcon> = {
  bidding: Gavel,
  won: Trophy,
  selling: Store,
  sold: PackageCheck,
  trades: Handshake,
  profile: Settings,
};

function TabLabel({ value, label }: { value: TabKey; label: string }) {
  const Icon = TAB_ICONS[value];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-4" />
      {label}
    </span>
  );
}

const LIMIT = 50;

// マイページの一覧で使う列
const MYPAGE_SELECT =
  "id, title, current_price, bid_count, end_at, status, highest_bidder_id, winner_id, relisted_to, item_images(path, position)";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default function MyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-card" />}>
        <MyPageContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MyPageContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const tab: TabKey =
    TABS.find((t) => t.value === one(params.tab))?.value ?? "bidding";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/mypage");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();
  const displayName = profile?.display_name ?? "ユーザー";

  let body: ReactNode;
  switch (tab) {
    case "bidding":
      body = <BiddingList userId={user.id} />;
      break;
    case "won":
      body = <WonList userId={user.id} />;
      break;
    case "selling":
      body = <SellingList userId={user.id} />;
      break;
    case "sold":
      body = <SoldList userId={user.id} />;
      break;
    case "trades":
      body = <TradesList userId={user.id} />;
      break;
    case "profile":
      body = (
        <ProfileForm
          key={displayName}
          displayName={displayName}
          error={one(params.error)}
          saved={one(params.saved) === "1"}
        />
      );
      break;
  }

  return (
    <div className="rounded-md bg-card shadow-sm">
      <div className="border-b px-4 py-4">
        <h1 className="border-l-4 border-primary pl-3 text-lg font-bold">
          マイページ
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{displayName}さん</p>
      </div>

      <nav
        aria-label="マイページのメニュー"
        className="flex overflow-x-auto border-b text-sm"
      >
        {TABS.map((t) =>
          t.value === tab ? (
            <span
              key={t.value}
              aria-current="page"
              className="whitespace-nowrap border-b-2 border-primary px-4 py-3 font-bold text-primary"
            >
              <TabLabel value={t.value} label={t.label} />
            </span>
          ) : (
            <Link
              key={t.value}
              href={`/mypage?tab=${t.value}`}
              className="whitespace-nowrap px-4 py-3 text-muted-foreground hover:text-foreground"
            >
              <TabLabel value={t.value} label={t.label} />
            </Link>
          ),
        )}
      </nav>

      <div>{body}</div>
    </div>
  );
}

/* ---------- 共通の部品 ---------- */

function Empty({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <div className="p-8 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      {href && cta && (
        <Button asChild size="sm" className="mt-4">
          <Link href={href}>{cta}</Link>
        </Button>
      )}
    </div>
  );
}

function Badge({
  tone,
  children,
}: {
  tone: "good" | "warn" | "neutral";
  children: ReactNode;
}) {
  const styles = {
    good: "bg-primary text-primary-foreground",
    warn: "bg-amber-100 text-amber-800",
    neutral: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

function ItemRow({
  item,
  actions,
  children,
}: {
  item: ItemCardData;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3 p-3 sm:p-4">
      <Link
        href={`/items/${item.id}`}
        className="relative size-20 shrink-0 overflow-hidden rounded border bg-muted sm:size-24"
      >
        {item.imageUrl ? (
          <Image src={item.imageUrl} alt="" fill sizes="96px" className="object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-muted-foreground">
            <ImageOff className="size-6" />
          </span>
        )}
      </Link>
      <div className="min-w-0 flex-1 space-y-1">
        <Link
          href={`/items/${item.id}`}
          className="line-clamp-2 text-sm font-medium hover:underline"
        >
          {item.title}
        </Link>
        <div className="space-y-1 text-sm">{children}</div>
      </div>
      {actions && (
        <div className="flex shrink-0 flex-col items-stretch gap-2">{actions}</div>
      )}
    </li>
  );
}

function LimitNote({ count }: { count: number }) {
  if (count < LIMIT) return null;
  return (
    <p className="border-t px-4 py-3 text-xs text-muted-foreground">
      新しい{LIMIT}件を表示しています。
    </p>
  );
}

/* ---------- 入札中 ---------- */

async function BiddingList({ userId }: { userId: string }) {
  const supabase = await createClient();

  // 自分の入札を、金額が高い順に読む → 商品ごとに、最初に出てきたものが最高額
  const { data: bids } = await supabase
    .from("bids")
    .select("item_id, amount")
    .eq("bidder_id", userId)
    .order("amount", { ascending: false })
    .limit(300);

  const myMax = new Map<string, number>();
  for (const bid of bids ?? []) {
    if (!myMax.has(bid.item_id)) myMax.set(bid.item_id, bid.amount);
  }
  const ids = [...myMax.keys()];

  if (ids.length === 0) {
    return <Empty text="入札中の商品はありません。" href="/items" cta="商品を探す" />;
  }

  const { data: items } = await supabase
    .from("items")
    .select(MYPAGE_SELECT)
    .in("id", ids)
    .eq("status", "active")
    .order("end_at", { ascending: true });

  if (!items?.length) {
    return <Empty text="入札中の商品はありません。" href="/items" cta="商品を探す" />;
  }

  return (
    <ul className="divide-y">
      {items.map((row) => {
        const isHighest = row.highest_bidder_id === userId;
        return (
          <ItemRow
            key={row.id}
            item={toItemCardData(row)}
            actions={
              !isHighest && (
                <Button asChild size="sm" className="font-bold">
                  <Link href={`/items/${row.id}`}>
                    <Gavel />
                    入札する
                  </Link>
                </Button>
              )
            }
          >
            <p>
              <span className="mr-1 text-[11px] text-muted-foreground">現在</span>
              <Price value={row.current_price} />
            </p>
            <p className="text-xs text-muted-foreground">
              あなたの入札額 {formatPrice(myMax.get(row.id) ?? 0)} ・ 入札{" "}
              {row.bid_count}件 ・ <RemainingTime endAt={row.end_at} />
            </p>
            <p>
              {isHighest ? (
                <Badge tone="good">最高額入札中</Badge>
              ) : (
                <Badge tone="warn">ほかの人が上回っています</Badge>
              )}
            </p>
          </ItemRow>
        );
      })}
    </ul>
  );
}

/* ---------- 落札した商品 ---------- */

async function WonList({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("items")
    .select(MYPAGE_SELECT)
    .eq("winner_id", userId)
    .order("end_at", { ascending: false })
    .limit(LIMIT);

  if (!items?.length) {
    return <Empty text="落札した商品はまだありません。" href="/items" cta="商品を探す" />;
  }

  return (
    <>
      <ul className="divide-y">
        {items.map((row) => (
          <ItemRow key={row.id} item={toItemCardData(row)}>
            <p>
              <span className="mr-1 text-[11px] text-muted-foreground">落札価格</span>
              <Price value={row.current_price} />
            </p>
            <p className="text-xs text-muted-foreground">
              終了 {formatDateTime(row.end_at)} ・ 入札 {row.bid_count}件
            </p>
            <p>
              <Badge tone="good">落札</Badge>
            </p>
          </ItemRow>
        ))}
      </ul>
      <LimitNote count={items.length} />
    </>
  );
}

/* ---------- 出品中 ---------- */

async function SellingList({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("items")
    .select(MYPAGE_SELECT)
    .eq("seller_id", userId)
    .eq("status", "active")
    .order("end_at", { ascending: true })
    .limit(LIMIT);

  if (!items?.length) {
    return (
      <Empty text="出品中の商品はありません。" href="/items/new" cta="出品する" />
    );
  }

  return (
    <>
      <ul className="divide-y">
        {items.map((row) => {
          const editable = row.bid_count === 0;
          return (
            <ItemRow
              key={row.id}
              item={toItemCardData(row)}
              actions={
                <>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/items/${row.id}/edit`}>
                      <Pencil />
                      追記
                    </Link>
                  </Button>
                  {editable && <DeleteItemButton itemId={row.id} />}
                </>
              }
            >
              <p>
                <span className="mr-1 text-[11px] text-muted-foreground">現在</span>
                <Price value={row.current_price} />
              </p>
              <p className="text-xs text-muted-foreground">
                入札 {row.bid_count}件 ・ <RemainingTime endAt={row.end_at} />
              </p>
              {!editable && (
                <p className="text-xs text-muted-foreground">
                  入札があるため、削除はできません(説明文の追記はできます)
                </p>
              )}
            </ItemRow>
          );
        })}
      </ul>
      <LimitNote count={items.length} />
    </>
  );
}

/* ---------- 出品終了 ---------- */

async function SoldList({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("items")
    .select(MYPAGE_SELECT)
    .eq("seller_id", userId)
    .eq("status", "ended")
    .order("end_at", { ascending: false })
    .limit(LIMIT);

  if (!items?.length) {
    return <Empty text="終了した出品はまだありません。" />;
  }

  const winnerIds = [
    ...new Set(items.map((row) => row.winner_id).filter((v): v is string => Boolean(v))),
  ];
  const { data: profiles } = winnerIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", winnerIds)
    : { data: [] };
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

  // 落札者がいても、取引がキャンセルされた商品は、再出品できる
  const { data: cancelledTrades } = winnerIds.length
    ? await supabase
        .from("transactions")
        .select("item_id")
        .eq("status", "cancelled")
        .in(
          "item_id",
          items.filter((row) => row.winner_id).map((row) => row.id),
        )
    : { data: [] };
  const cancelledItemIds = new Set((cancelledTrades ?? []).map((t) => t.item_id));

  return (
    <>
      <ul className="divide-y">
        {items.map((row) => (
          <ItemRow
            key={row.id}
            item={toItemCardData(row)}
            actions={
              (!row.winner_id || cancelledItemIds.has(row.id)) &&
              (row.relisted_to ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/items/${row.relisted_to}`}>再出品を見る</Link>
                </Button>
              ) : (
                <RelistButton itemId={row.id} />
              ))
            }
          >
            {row.winner_id ? (
              <>
                <p>
                  <span className="mr-1 text-[11px] text-muted-foreground">落札価格</span>
                  <Price value={row.current_price} />
                </p>
                <p className="text-xs text-muted-foreground">
                  落札者 {maskName(names.get(row.winner_id) ?? "ユーザー")} ・ 終了{" "}
                  {formatDateTime(row.end_at)}
                </p>
                <p>
                  {cancelledItemIds.has(row.id) ? (
                    <Badge tone="neutral">取引キャンセル</Badge>
                  ) : (
                    <Badge tone="good">落札されました</Badge>
                  )}
                  {row.relisted_to && (
                    <span className="ml-1">
                      <Badge tone="good">再出品済み</Badge>
                    </span>
                  )}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  終了 {formatDateTime(row.end_at)}
                </p>
                <p>
                  <Badge tone="neutral">入札なしで終了</Badge>
                  {row.relisted_to && (
                    <span className="ml-1">
                      <Badge tone="good">再出品済み</Badge>
                    </span>
                  )}
                </p>
              </>
            )}
          </ItemRow>
        ))}
      </ul>
      <LimitNote count={items.length} />
    </>
  );
}

/* ---------- 取引 ---------- */

function tradeHint(status: string, isSeller: boolean) {
  switch (status) {
    case "awaiting_address":
      return isSeller
        ? { text: "落札者の配送先の入力待ちです", needsAction: false }
        : { text: "配送先の入力をお願いします", needsAction: true };
    case "awaiting_shipment":
      return isSeller
        ? { text: "発送をお願いします", needsAction: true }
        : { text: "出品者の発送待ちです", needsAction: false };
    case "shipped":
      return isSeller
        ? { text: "落札者の受け取り連絡待ちです", needsAction: false }
        : { text: "届いたら、受け取りを連絡してください", needsAction: true };
    case "cancelled":
      return { text: "取引はキャンセルされました", needsAction: false };
    default:
      return { text: "取引が完了しました", needsAction: false };
  }
}

async function TradesList({ userId }: { userId: string }) {
  const supabase = await createClient();

  // 自分が出品者か落札者の取引だけが返ってくる(RLS)
  const { data: trades } = await supabase
    .from("transactions")
    .select(
      "id, status, seller_id, created_at, items(id, title, current_price, bid_count, end_at, status, item_images(path, position))",
    )
    .order("created_at", { ascending: false })
    .limit(LIMIT);

  if (!trades?.length) {
    return (
      <Empty text="取引中の商品はまだありません。落札したときや、出品した商品が落札されたときに、ここに表示されます。" />
    );
  }

  // 完了・キャンセルした取引のうち、自分がまだ評価していないものを調べる
  const { data: myRatings } = await supabase
    .from("ratings")
    .select("transaction_id")
    .eq("rater_id", userId)
    .in(
      "transaction_id",
      trades.map((trade) => trade.id),
    );
  const rated = new Set((myRatings ?? []).map((r) => r.transaction_id));

  return (
    <>
      <ul className="divide-y">
        {trades.map((trade) => {
          if (!trade.items) return null;
          const isSeller = trade.seller_id === userId;
          const needsRating =
            (trade.status === "completed" || trade.status === "cancelled") &&
            !rated.has(trade.id);
          const hint = needsRating
            ? { text: "取引の評価をお願いします", needsAction: true }
            : tradeHint(trade.status, isSeller);

          return (
            <ItemRow
              key={trade.id}
              item={toItemCardData(trade.items)}
              actions={
                <Button asChild size="sm" className="font-bold">
                  <Link href={`/transactions/${trade.id}`}>
                    <Handshake />
                    取引ページへ
                  </Link>
                </Button>
              }
            >
              <p>
                <span className="mr-1 text-[11px] text-muted-foreground">
                  {trade.status === "completed" ? "取引価格" : "落札価格"}
                </span>
                <Price value={trade.items.current_price} />
              </p>
              <p className="text-xs text-muted-foreground">{hint.text}</p>
              <p>
                <Badge tone="neutral">{isSeller ? "あなたは出品者" : "あなたは落札者"}</Badge>
                {hint.needsAction && (
                  <span className="ml-1">
                    <Badge tone="warn">あなたの対応待ち</Badge>
                  </span>
                )}
                {trade.status === "completed" && (
                  <span className="ml-1">
                    <Badge tone="good">取引完了</Badge>
                  </span>
                )}
                {trade.status === "cancelled" && (
                  <span className="ml-1">
                    <Badge tone="neutral">キャンセル</Badge>
                  </span>
                )}
              </p>
            </ItemRow>
          );
        })}
      </ul>
      <LimitNote count={trades.length} />
    </>
  );
}

/* ---------- 設定 ---------- */

function ProfileForm({
  displayName,
  error,
  saved,
}: {
  displayName: string;
  error: string;
  saved: boolean;
}) {
  return (
    <form action={updateDisplayName} className="max-w-sm space-y-4 p-4">
      <div className="space-y-2">
        <Label htmlFor="display_name">ユーザー名</Label>
        <Input
          id="display_name"
          name="display_name"
          defaultValue={displayName}
          maxLength={30}
          required
        />
        <p className="text-xs text-muted-foreground">
          出品者として表示されます。入札者としては、先頭の1文字だけが表示されます。
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && <p className="text-sm text-muted-foreground">保存しました。</p>}

      <Button type="submit" className="font-bold">
        保存する
      </Button>
    </form>
  );
}
