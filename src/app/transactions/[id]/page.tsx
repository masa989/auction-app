import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Ban,
  Check,
  ImageOff,
  MapPin,
  MessagesSquare,
  PackageCheck,
  Star,
  Trophy,
  Truck,
} from "lucide-react";
import { LiveTradeUpdates } from "@/components/live-trade-updates";
import { Price } from "@/components/price";
import { RatingSummary } from "@/components/rating-summary";
import { RelistButton } from "@/components/relist-button";
import { TradeMessageForm } from "@/components/trade-message-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime } from "@/lib/format";
import { getItemImageUrl } from "@/lib/items";
import { RATING_OPTIONS, ratingMeta } from "@/lib/ratings";
import { createClient } from "@/lib/supabase/server";
import {
  cancelTrade,
  markReceived,
  markShipped,
  submitAddress,
  submitRating,
} from "./actions";

export const metadata: Metadata = {
  title: "取引ページ",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ error?: string }>;

const STEPS = [
  { label: "落札", icon: Trophy },
  { label: "配送先の入力", icon: MapPin },
  { label: "発送", icon: Truck },
  { label: "受け取り・完了", icon: PackageCheck },
];

const TEXTAREA_CLASS =
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]";

// いま進んでいる段階(0始まり)。4 = すべて完了
function currentStep(status: string) {
  switch (status) {
    case "awaiting_address":
      return 1;
    case "awaiting_shipment":
      return 2;
    case "shipped":
      return 3;
    default:
      return 4;
  }
}

export default function TradePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <Suspense
        fallback={<div className="h-[480px] animate-pulse rounded-md bg-card" />}
      >
        <TradeContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TradeContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/transactions/${id}`)}`);
  }

  // 出品者と落札者の2人以外には、取引は返ってこない(RLS)
  const { data: trade } = await supabase
    .from("transactions")
    .select(
      "*, items(id, title, current_price, relisted_to, item_images(path, position))",
    )
    .eq("id", id)
    .maybeSingle();

  if (!trade) notFound();

  const isSeller = trade.seller_id === user.id;
  const otherId = isSeller ? trade.buyer_id : trade.seller_id;

  const [
    { data: messageRows },
    { data: other },
    { data: ratingRows },
    { data: summaryRows },
  ] = await Promise.all([
    // 新しい順に取得する(表示は、画面側で下が新しくなるように並べる)
    supabase
      .from("transaction_messages")
      .select("id, sender_id, kind, body, created_at")
      .eq("transaction_id", id)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("display_name").eq("id", otherId).single(),
    supabase
      .from("ratings")
      .select("rater_id, rating, comment, created_at")
      .eq("transaction_id", id),
    supabase.rpc("rating_summary", { p_user_id: otherId }),
  ]);

  const messages = messageRows ?? [];
  const otherName = other?.display_name ?? "ユーザー";
  const otherRating = summaryRows?.[0] ?? { good: 0, normal: 0, bad: 0 };
  const myRating = ratingRows?.find((r) => r.rater_id === user.id);
  const theirRating = ratingRows?.find((r) => r.rater_id === otherId);

  const item = trade.items;
  const cover = item
    ? [...item.item_images].sort((a, b) => a.position - b.position)[0]
    : undefined;
  const imageUrl = cover ? getItemImageUrl(cover.path) : null;

  const cancelled = trade.status === "cancelled";
  const canCancel =
    trade.status === "awaiting_address" || trade.status === "awaiting_shipment";
  const canRate = trade.status === "completed" || cancelled;
  const step = currentStep(trade.status);

  // 取引の進み具合に合わせた、操作の欄
  let panel: ReactNode;
  if (cancelled) {
    panel = (
      <div className="space-y-4">
        <p className="flex items-center gap-2 font-bold text-destructive">
          <Ban className="size-5" />
          この取引はキャンセルされました
        </p>
        <dl className="border-t">
          <Field label="キャンセルした人">
            {trade.cancelled_by === trade.seller_id ? "出品者" : "落札者"}
          </Field>
          <Field label="理由">{trade.cancel_reason}</Field>
          <Field label="日時">
            {trade.cancelled_at ? formatDateTime(trade.cancelled_at) : ""}
          </Field>
        </dl>
        {isSeller && item && (
          <div className="space-y-2 rounded bg-muted p-3">
            {item.relisted_to ? (
              <Link
                href={`/items/${item.relisted_to}`}
                className="text-sm text-sky-700 hover:underline"
              >
                再出品された商品を見る
              </Link>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  この商品は、同じ内容で再出品できます。
                </p>
                <RelistButton itemId={item.id} />
              </>
            )}
          </div>
        )}
      </div>
    );
  } else if (trade.status === "awaiting_address") {
    panel = isSeller ? (
      <Waiting>
        落札者の配送先の入力を待っています。メッセージで、連絡を取ることもできます。
      </Waiting>
    ) : (
      <AddressForm
        tradeId={trade.id}
        defaults={trade}
        label="配送先を送る"
        lead="商品を受け取る住所を入力してください。入力した内容は、出品者にだけ表示されます。"
      />
    );
  } else if (trade.status === "awaiting_shipment") {
    panel = isSeller ? (
      <div className="space-y-5">
        <AddressBlock trade={trade} />
        <ShipForm tradeId={trade.id} />
      </div>
    ) : (
      <div className="space-y-4">
        <Waiting>出品者の発送を待っています。</Waiting>
        <AddressForm
          tradeId={trade.id}
          defaults={trade}
          label="配送先を更新する"
          lead="発送の前なら、配送先を変更できます。"
        />
      </div>
    );
  } else if (trade.status === "shipped") {
    panel = (
      <div className="space-y-5">
        <ShipInfo trade={trade} />
        {isSeller ? (
          <>
            <AddressBlock trade={trade} />
            <Waiting>落札者の受け取りの連絡を待っています。</Waiting>
          </>
        ) : (
          <form action={markReceived} className="space-y-3">
            <input type="hidden" name="transaction_id" value={trade.id} />
            <p className="text-sm text-muted-foreground">
              商品が届いて、内容を確認できたら、受け取りを連絡してください。連絡すると、取引が完了します。
            </p>
            <Button type="submit" className="font-bold">
              <PackageCheck />
              商品を受け取りました
            </Button>
          </form>
        )}
        <p className="text-xs text-muted-foreground">
          発送後は、この画面からキャンセルできません。問題がある場合は、メッセージで相談してください。
        </p>
      </div>
    );
  } else {
    panel = (
      <div className="space-y-4">
        <p className="flex items-center gap-2 font-bold text-primary">
          <Check className="size-5" />
          取引が完了しました
        </p>
        <ShipInfo trade={trade} />
        {trade.received_at && (
          <p className="text-sm text-muted-foreground">
            受け取りの連絡: {formatDateTime(trade.received_at)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 取引の間だけ、新しいメッセージや進み具合を受け取って、画面を更新する */}
      <LiveTradeUpdates transactionId={trade.id} />

      <nav aria-label="パンくずリスト" className="text-xs">
        <Link href="/mypage?tab=trades" className="text-sky-700 hover:underline">
          マイページ(取引)
        </Link>
      </nav>

      <section className="space-y-5 rounded-md bg-card p-4 shadow-sm md:p-6">
        <div className="flex gap-4">
          <Link
            href={item ? `/items/${item.id}` : "/items"}
            className="relative size-20 shrink-0 overflow-hidden rounded border bg-muted sm:size-24"
          >
            {imageUrl ? (
              <Image src={imageUrl} alt="" fill sizes="96px" className="object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center text-muted-foreground">
                <ImageOff className="size-6" />
              </span>
            )}
          </Link>
          <div className="min-w-0 space-y-1">
            <h1 className="line-clamp-2 text-lg font-bold">
              {item ? (
                <Link href={`/items/${item.id}`} className="hover:underline">
                  {item.title}
                </Link>
              ) : (
                "商品"
              )}
            </h1>
            {item && (
              <p>
                <span className="mr-1 text-xs text-muted-foreground">落札価格</span>
                <Price value={item.current_price} />
              </p>
            )}
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span>あなたは{isSeller ? "出品者" : "落札者"}です。取引相手:</span>
              <Link
                href={`/users/${otherId}`}
                className="text-sky-700 hover:underline"
              >
                {otherName}
              </Link>
              <span>({isSeller ? "落札者" : "出品者"})</span>
              <RatingSummary {...otherRating} />
            </p>
          </div>
        </div>

        {!cancelled && (
          <ol className="flex items-start gap-2 text-xs sm:text-sm">
            {STEPS.map(({ label, icon: Icon }, index) => {
              const done = index < step;
              const active = index === step;
              return (
                <li
                  key={label}
                  className="flex flex-1 flex-col items-center gap-1 text-center"
                >
                  <span
                    className={`flex size-8 items-center justify-center rounded-full ${
                      done
                        ? "bg-primary text-primary-foreground"
                        : active
                          ? "border-2 border-primary text-primary"
                          : "border text-muted-foreground"
                    }`}
                  >
                    {done ? <Check className="size-4" /> : <Icon className="size-4" />}
                  </span>
                  <span
                    className={
                      active
                        ? "font-bold text-primary"
                        : done
                          ? ""
                          : "text-muted-foreground"
                    }
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {error && (
        <p
          role="alert"
          className="rounded border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <section className="rounded-md bg-card shadow-sm">
        <SectionTitle icon={<Truck className="size-5" />}>発送のやり取り</SectionTitle>
        <div className="space-y-5 p-4 md:p-6">
          {panel}

          {canCancel && (
            <details className="rounded-md border">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-destructive [&::-webkit-details-marker]:hidden">
                <Ban className="size-4" />
                この取引をキャンセルする
              </summary>
              <form action={cancelTrade} className="space-y-3 border-t p-4">
                <input type="hidden" name="transaction_id" value={trade.id} />
                <p className="text-xs text-muted-foreground">
                  キャンセルすると、取引は元に戻せません。相手にお知らせが届きます。
                  {isSeller && "キャンセルした商品は、あとから再出品できます。"}
                </p>
                <div className="space-y-2">
                  <Label htmlFor="reason">キャンセルの理由</Label>
                  <textarea
                    id="reason"
                    name="reason"
                    rows={3}
                    maxLength={300}
                    required
                    className={TEXTAREA_CLASS}
                  />
                </div>
                <Button type="submit" variant="destructive">
                  <Ban />
                  キャンセルする
                </Button>
              </form>
            </details>
          )}
        </div>
      </section>

      {canRate && (
        <section className="rounded-md bg-card shadow-sm">
          <SectionTitle icon={<Star className="size-5" />}>取引の評価</SectionTitle>
          <div className="space-y-5 p-4 md:p-6">
            <div>
              <h3 className="mb-2 text-sm font-bold">あなたから{otherName}さんへの評価</h3>
              {myRating ? (
                <RatingCard rating={myRating} />
              ) : (
                <RatingForm tradeId={trade.id} />
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-bold">{otherName}さんからあなたへの評価</h3>
              {theirRating ? (
                <RatingCard rating={theirRating} />
              ) : (
                <Waiting>まだ評価は届いていません。</Waiting>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="rounded-md bg-card shadow-sm">
        <SectionTitle icon={<MessagesSquare className="size-5" />}>メッセージ</SectionTitle>
        <div className="space-y-4 p-4 md:p-6">
          {/* 新しい順に並んだデータを、下が新しくなるように表示する */}
          <div className="flex max-h-[32rem] flex-col-reverse gap-3 overflow-y-auto">
            {messages.map((message) => {
              const time = formatDateTime(message.created_at);

              if (message.kind === "system") {
                return (
                  <div key={message.id} className="text-center">
                    <span className="inline-block rounded bg-muted px-3 py-1 text-xs text-muted-foreground">
                      {message.body}
                    </span>
                    <div className="mt-0.5 text-[10px] text-muted-foreground">
                      {time}
                    </div>
                  </div>
                );
              }

              const mine = message.sender_id === user.id;
              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                >
                  <span className="text-[11px] text-muted-foreground">
                    {mine ? "あなた" : otherName}
                  </span>
                  <p
                    className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm ${
                      mine ? "bg-accent" : "bg-muted"
                    }`}
                  >
                    {message.body}
                  </p>
                  <span className="text-[10px] text-muted-foreground">{time}</span>
                </div>
              );
            })}
          </div>

          <TradeMessageForm transactionId={trade.id} />
        </div>
      </section>
    </div>
  );
}

/* ---------- 部品 ---------- */

type TradeRow = {
  ship_name: string | null;
  ship_postal_code: string | null;
  ship_address: string | null;
  ship_phone: string | null;
  carrier: string | null;
  tracking_number: string | null;
  shipped_at: string | null;
};

function SectionTitle({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <h2 className="border-b px-4 py-3 text-lg font-bold">
      <span className="flex items-center gap-2 border-l-4 border-primary pl-3">
        {icon}
        {children}
      </span>
    </h2>
  );
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="rounded bg-muted p-3 text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-b py-2 text-sm">
      <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1 break-words">{children}</dd>
    </div>
  );
}

// 出品者に見せる、落札者の配送先
function AddressBlock({ trade }: { trade: TradeRow }) {
  return (
    <div>
      <h3 className="mb-1 flex items-center gap-1.5 text-sm font-bold">
        <MapPin className="size-4" />
        落札者の配送先
      </h3>
      <dl className="border-t">
        <Field label="お名前">{trade.ship_name}</Field>
        <Field label="郵便番号">{trade.ship_postal_code}</Field>
        <Field label="住所">{trade.ship_address}</Field>
        <Field label="電話番号">{trade.ship_phone ?? "未入力"}</Field>
      </dl>
    </div>
  );
}

function ShipInfo({ trade }: { trade: TradeRow }) {
  return (
    <div>
      <h3 className="mb-1 flex items-center gap-1.5 text-sm font-bold">
        <Truck className="size-4" />
        発送の情報
      </h3>
      <dl className="border-t">
        <Field label="配送業者">{trade.carrier}</Field>
        <Field label="追跡番号">{trade.tracking_number ?? "なし"}</Field>
        <Field label="発送日時">
          {trade.shipped_at ? formatDateTime(trade.shipped_at) : ""}
        </Field>
      </dl>
    </div>
  );
}

// 落札者が、配送先を入力・更新するフォーム
function AddressForm({
  tradeId,
  defaults,
  label,
  lead,
}: {
  tradeId: string;
  defaults: TradeRow;
  label: string;
  lead: string;
}) {
  return (
    <form action={submitAddress} className="space-y-4">
      <input type="hidden" name="transaction_id" value={tradeId} />
      <p className="text-sm text-muted-foreground">{lead}</p>

      <div className="space-y-2">
        <Label htmlFor="name">お名前</Label>
        <Input
          id="name"
          name="name"
          defaultValue={defaults.ship_name ?? ""}
          maxLength={100}
          autoComplete="name"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="postal_code">郵便番号</Label>
        <Input
          id="postal_code"
          name="postal_code"
          defaultValue={defaults.ship_postal_code ?? ""}
          maxLength={20}
          placeholder="123-4567"
          autoComplete="postal-code"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">住所</Label>
        <Input
          id="address"
          name="address"
          defaultValue={defaults.ship_address ?? ""}
          maxLength={300}
          autoComplete="street-address"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">電話番号(任意)</Label>
        <Input
          id="phone"
          name="phone"
          defaultValue={defaults.ship_phone ?? ""}
          maxLength={30}
          autoComplete="tel"
        />
      </div>

      <Button type="submit" className="font-bold">
        <MapPin />
        {label}
      </Button>
    </form>
  );
}

// 出品者が、発送したことを連絡するフォーム
function ShipForm({ tradeId }: { tradeId: string }) {
  return (
    <form action={markShipped} className="space-y-4">
      <input type="hidden" name="transaction_id" value={tradeId} />
      <h3 className="flex items-center gap-1.5 text-sm font-bold">
        <Truck className="size-4" />
        発送の連絡
      </h3>
      <p className="text-sm text-muted-foreground">
        商品を発送したら、配送業者と追跡番号を入力して連絡してください。落札者にお知らせが届きます。
      </p>

      <div className="space-y-2">
        <Label htmlFor="carrier">配送業者</Label>
        <Input
          id="carrier"
          name="carrier"
          list="carriers"
          maxLength={50}
          placeholder="例: ヤマト運輸"
          required
        />
        <datalist id="carriers">
          <option value="ヤマト運輸" />
          <option value="日本郵便" />
          <option value="佐川急便" />
        </datalist>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tracking_number">追跡番号(任意)</Label>
        <Input
          id="tracking_number"
          name="tracking_number"
          maxLength={50}
          inputMode="numeric"
        />
      </div>

      <Button type="submit" className="font-bold">
        <Truck />
        発送したことを連絡する
      </Button>
    </form>
  );
}

// 評価を送るフォーム(1回だけ。あとから変更できない)
function RatingForm({ tradeId }: { tradeId: string }) {
  return (
    <form action={submitRating} className="space-y-4">
      <input type="hidden" name="transaction_id" value={tradeId} />
      <p className="text-sm text-muted-foreground">
        取引の相手の対応を、評価してください。評価は、あとから変更できません。
      </p>

      <div className="grid grid-cols-3 gap-2">
        {RATING_OPTIONS.map((option) => {
          const Icon = option.icon;
          return (
            <label
              key={option.value}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-md border p-3 text-center text-sm has-[:checked]:border-primary has-[:checked]:bg-accent"
            >
              <input
                type="radio"
                name="rating"
                value={option.value}
                required
                className="sr-only"
              />
              <Icon className={`size-6 ${option.color}`} />
              {option.label}
            </label>
          );
        })}
      </div>

      <div className="space-y-2">
        <Label htmlFor="comment">コメント(任意・200文字まで)</Label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          maxLength={200}
          className={TEXTAREA_CLASS}
        />
      </div>

      <Button type="submit" className="font-bold">
        <Star />
        評価を送る
      </Button>
    </form>
  );
}

function RatingCard({
  rating,
}: {
  rating: { rating: string; comment: string; created_at: string };
}) {
  const meta = ratingMeta(rating.rating);
  const Icon = meta.icon;
  return (
    <div className="flex gap-3 rounded border p-3 text-sm">
      <Icon className={`mt-0.5 size-5 shrink-0 ${meta.color}`} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-bold">{meta.label}</p>
        {rating.comment && (
          <p className="whitespace-pre-wrap break-words">{rating.comment}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {formatDateTime(rating.created_at)}
        </p>
      </div>
    </div>
  );
}
