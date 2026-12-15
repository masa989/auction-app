import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Check, ImageOff } from "lucide-react";
import { LiveTradeUpdates } from "@/components/live-trade-updates";
import { Price } from "@/components/price";
import { TradeMessageForm } from "@/components/trade-message-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime } from "@/lib/format";
import { getItemImageUrl } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";
import { markReceived, markShipped, submitAddress } from "./actions";

export const metadata: Metadata = {
  title: "取引ページ",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ error?: string }>;

const STEPS = ["落札", "配送先の入力", "発送", "受け取り・完了"];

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
    .select("*, items(id, title, current_price, item_images(path, position))")
    .eq("id", id)
    .maybeSingle();

  if (!trade) notFound();

  const isSeller = trade.seller_id === user.id;
  const otherId = isSeller ? trade.buyer_id : trade.seller_id;

  const [{ data: messageRows }, { data: other }] = await Promise.all([
    // 新しい順に取得する(表示は、画面側で下が新しくなるように並べる)
    supabase
      .from("transaction_messages")
      .select("id, sender_id, kind, body, created_at")
      .eq("transaction_id", id)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("display_name").eq("id", otherId).single(),
  ]);

  const messages = messageRows ?? [];
  const otherName = other?.display_name ?? "ユーザー";
  const item = trade.items;
  const cover = item
    ? [...item.item_images].sort((a, b) => a.position - b.position)[0]
    : undefined;
  const imageUrl = cover ? getItemImageUrl(cover.path) : null;
  const step = currentStep(trade.status);

  // 取引の進み具合に合わせた、操作の欄
  let panel: ReactNode;
  if (trade.status === "awaiting_address") {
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
              商品を受け取りました
            </Button>
          </form>
        )}
      </div>
    );
  } else {
    panel = (
      <div className="space-y-4">
        <p className="font-bold text-primary">取引が完了しました</p>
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
            <p className="text-sm text-muted-foreground">
              あなたは{isSeller ? "出品者" : "落札者"}です。取引相手:{" "}
              {otherName}({isSeller ? "落札者" : "出品者"})
            </p>
          </div>
        </div>

        <ol className="flex items-start gap-2 text-xs sm:text-sm">
          {STEPS.map((label, index) => {
            const done = index < step;
            const active = index === step;
            return (
              <li
                key={label}
                className="flex flex-1 flex-col items-center gap-1 text-center"
              >
                <span
                  className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${
                    done
                      ? "bg-primary text-primary-foreground"
                      : active
                        ? "border-2 border-primary text-primary"
                        : "border text-muted-foreground"
                  }`}
                >
                  {done ? <Check className="size-4" /> : index + 1}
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
        <h2 className="border-b px-4 py-3 text-lg font-bold">
          <span className="border-l-4 border-primary pl-3">発送のやり取り</span>
        </h2>
        <div className="p-4 md:p-6">{panel}</div>
      </section>

      <section className="rounded-md bg-card shadow-sm">
        <h2 className="border-b px-4 py-3 text-lg font-bold">
          <span className="border-l-4 border-primary pl-3">メッセージ</span>
        </h2>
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
      <h3 className="mb-1 text-sm font-bold">落札者の配送先</h3>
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
      <h3 className="mb-1 text-sm font-bold">発送の情報</h3>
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
      <h3 className="text-sm font-bold">発送の連絡</h3>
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
        発送したことを連絡する
      </Button>
    </form>
  );
}
