import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { NotificationLink } from "@/components/notification-link";
import { redirect } from "next/navigation";
import {
  Ban,
  Check,
  Clock,
  Coins,
  Gavel,
  MapPin,
  MessageCircle,
  Star,
  TrendingUp,
  Trophy,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { markAllRead } from "./actions";

export const metadata: Metadata = {
  title: "お知らせ",
};

export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-card" />}>
        <NotificationsContent />
      </Suspense>
    </div>
  );
}

function describe(type: string, title: string, amount: number | null) {
  const price = amount === null ? "" : formatPrice(amount);

  switch (type) {
    case "won":
      return {
        icon: <Trophy className="size-5 text-primary" />,
        text: `「${title}」を${price}で落札しました。おめでとうございます!`,
      };
    case "sold":
      return {
        icon: <Gavel className="size-5 text-primary" />,
        text: `出品した「${title}」が${price}で落札されました。`,
      };
    case "unsold":
      return {
        icon: <Clock className="size-5 text-muted-foreground" />,
        text: `出品した「${title}」は、入札なしで終了しました。`,
      };
    case "trade_message":
      return {
        icon: <MessageCircle className="size-5 text-primary" />,
        text: `「${title}」の取引ページに、新しいメッセージが届いています。`,
      };
    case "trade_address":
      return {
        icon: <MapPin className="size-5 text-primary" />,
        text: `「${title}」の落札者が、配送先を入力しました。発送をお願いします。`,
      };
    case "trade_shipped":
      return {
        icon: <Truck className="size-5 text-primary" />,
        text: `「${title}」が発送されました。届いたら、取引ページで受け取りを連絡してください。`,
      };
    case "trade_completed":
      return {
        icon: <Check className="size-5 text-primary" />,
        text: `「${title}」の取引が完了しました。`,
      };
    case "trade_cancelled":
      return {
        icon: <Ban className="size-5 text-destructive" />,
        text: `「${title}」の取引がキャンセルされました。`,
      };
    case "trade_rated":
      return {
        icon: <Star className="size-5 text-primary" />,
        text: `「${title}」の取引で、相手があなたを評価しました。`,
      };
    case "bid":
      return {
        icon: <Coins className="size-5 text-primary" />,
        text: `出品した「${title}」に、${price}の入札がありました。`,
      };
    case "outbid":
      return {
        icon: <TrendingUp className="size-5 text-amber-600" />,
        text: `「${title}」で、ほかの人があなたの入札額を上回りました(現在${price})。`,
      };
    default:
      return { icon: null as ReactNode, text: `「${title}」に動きがありました。` };
  }
}

async function NotificationsContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/notifications");

  const { data: rows } = await supabase
    .from("notifications")
    .select("id, type, amount, read_at, created_at, transaction_id, items(id, title)")
    .order("created_at", { ascending: false })
    .limit(50);

  const notifications = rows ?? [];
  const hasUnread = notifications.some((row) => row.read_at === null);

  return (
    <div className="rounded-md bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-4 py-4">
        <h1 className="border-l-4 border-primary pl-3 text-lg font-bold">
          お知らせ
        </h1>
        {hasUnread && (
          <form action={markAllRead}>
            <Button type="submit" variant="outline" size="sm">
              すべて既読にする
            </Button>
          </form>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">
          お知らせはまだありません。落札や、入札が上回られたときなどに届きます。
        </p>
      ) : (
        <ul className="divide-y">
          {notifications.map((row) => {
            const unread = row.read_at === null;
            const item = row.items;
            const { icon, text } = describe(
              row.type,
              item?.title ?? "商品",
              row.amount,
            );

            return (
              <li key={row.id}>
                <NotificationLink
                  notificationId={row.id}
                  href={
                    row.transaction_id
                      ? `/transactions/${row.transaction_id}`
                      : item
                        ? `/items/${item.id}`
                        : "/items"
                  }
                  unread={unread}
                  className={`flex gap-3 p-4 hover:bg-muted/60 ${unread ? "bg-accent/50" : ""}`}
                >
                  <span className="mt-0.5 shrink-0">{icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-6">{text}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {formatDateTime(row.created_at)}
                    </span>
                  </span>
                  {unread && (
                    <span
                      aria-label="未読"
                      className="mt-2 size-2 shrink-0 rounded-full bg-primary"
                    />
                  )}
                </NotificationLink>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
