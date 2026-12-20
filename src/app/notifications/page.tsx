import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Ban,
  Check,
  Clock,
  Coins,
  Gavel,
  Handshake,
  MapPin,
  Megaphone,
  MessageCircle,
  Star,
  TrendingUp,
  Trophy,
  Truck,
} from "lucide-react";
import { AnnouncementList } from "@/components/announcement-list";
import { MarkAnnouncementsSeen } from "@/components/mark-announcements-seen";
import { NotificationLink } from "@/components/notification-link";
import { Button } from "@/components/ui/button";
import { countUnreadAnnouncements, getAnnouncementSeenAt } from "@/lib/announcement-unread";
import { formatDateTime, formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { markAllRead } from "./actions";

export const metadata: Metadata = {
  title: "お知らせ",
};

type SearchParams = Promise<{ tab?: string }>;

const TABS = [
  { value: "trade", label: "取引関連の通知", icon: Handshake },
  { value: "announcements", label: "運営からのお知らせ", icon: Megaphone },
] as const;

export default function NotificationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-card" />}>
        <NotificationsContent searchParams={searchParams} />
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
    case "outbid":
      return {
        icon: <TrendingUp className="size-5 text-amber-600" />,
        text: `「${title}」で、ほかの人があなたの入札額を上回りました(現在${price})。`,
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
    default:
      return { icon: null as ReactNode, text: `「${title}」に動きがありました。` };
  }
}

async function NotificationsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { tab: rawTab } = await searchParams;
  const tab = TABS.find((t) => t.value === rawTab)?.value ?? "trade";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/notifications");

  // タブに出す、未読の件数
  const [{ count: tradeUnread }, { data: profile }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
    supabase.from("profiles").select("created_at").eq("id", user.id).single(),
  ]);
  // お知らせを、どこまで見たか(記録がなければ、登録した日時)
  const seenAt = await getAnnouncementSeenAt(profile?.created_at ?? null);
  const unreadCounts = {
    trade: tradeUnread ?? 0,
    announcements: await countUnreadAnnouncements(seenAt),
  };

  return (
    <div className="rounded-md bg-card shadow-sm">
      <div className="border-b px-4 py-4">
        <h1 className="border-l-4 border-primary pl-3 text-lg font-bold">
          お知らせ
        </h1>
      </div>

      <nav aria-label="お知らせの種類" className="flex border-b text-sm">
        {TABS.map((t) => {
          const Icon = t.icon;
          const unread = unreadCounts[t.value];
          const content = (
            <span className="inline-flex items-center gap-1.5">
              <Icon className="size-4" />
              {t.label}
              {unread > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold leading-4 text-primary-foreground">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </span>
          );
          return t.value === tab ? (
            <span
              key={t.value}
              aria-current="page"
              className="flex-1 border-b-2 border-primary px-3 py-3 text-center font-bold text-primary sm:flex-none sm:px-5"
            >
              {content}
            </span>
          ) : (
            <Link
              key={t.value}
              href={`/notifications?tab=${t.value}`}
              className="flex-1 px-3 py-3 text-center text-muted-foreground hover:text-foreground sm:flex-none sm:px-5"
            >
              {content}
            </Link>
          );
        })}
      </nav>

      {tab === "trade" ? (
        <TradeNotifications />
      ) : (
        <Announcements seenAt={seenAt} />
      )}
    </div>
  );
}

/* ---------- 取引関連の通知 ---------- */

async function TradeNotifications() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("notifications")
    .select("id, type, amount, read_at, created_at, transaction_id, items(id, title)")
    .order("created_at", { ascending: false })
    .limit(50);

  const notifications = rows ?? [];
  const hasUnread = notifications.some((row) => row.read_at === null);

  return (
    <div>
      {hasUnread && (
        <div className="flex justify-end border-b px-4 py-2">
          <form action={markAllRead}>
            <Button type="submit" variant="outline" size="sm">
              <Check />
              すべて既読にする
            </Button>
          </form>
        </div>
      )}

      {notifications.length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">
          取引関連の通知はまだありません。落札や、入札が上回られたときなどに届きます。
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

/* ---------- 運営からのお知らせ(microCMS) ---------- */

function Announcements({ seenAt }: { seenAt: string | null }) {
  return (
    <div>
      {/* この一覧を開いたことを記録する(この画面では、NEW の表示は残る) */}
      <MarkAnnouncementsSeen />
      <AnnouncementList seenAt={seenAt} />
    </div>
  );
}
