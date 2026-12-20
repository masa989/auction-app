import Link from "next/link";
import { Pin } from "lucide-react";
import { getAnnouncements } from "@/lib/microcms";

// microCMS のお知らせの一覧。seenAt より新しく公開されたものには「NEW」を付ける
export async function AnnouncementList({ seenAt }: { seenAt: string | null }) {
  let items;
  try {
    items = await getAnnouncements();
  } catch {
    return (
      <p className="p-6 text-sm text-destructive">
        お知らせを読み込めませんでした。時間をおいて再度お試しください。
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-muted-foreground">
        お知らせはまだありません。
      </p>
    );
  }

  return (
    <ul className="divide-y">
      {items.map((item) => {
        const isNew =
          seenAt !== null &&
          Boolean(item.publishedAt) &&
          new Date(item.publishedAt as string) > new Date(seenAt);

        return (
          <li key={item.id}>
            <Link
              href={`/announcements/${item.id}`}
              className={`block space-y-1 p-4 hover:bg-muted/60 ${isNew ? "bg-accent/50" : ""}`}
            >
              <span className="flex flex-wrap items-center gap-2">
                {item.pinned && <Pin className="size-4 shrink-0 text-primary" />}
                {isNew && (
                  <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    NEW
                  </span>
                )}
                {item.category?.[0] && (
                  <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {item.category[0]}
                  </span>
                )}
                <span className="font-bold">{item.title}</span>
              </span>
              {item.publishedAt && (
                <span className="block text-xs text-muted-foreground">
                  {new Date(item.publishedAt).toLocaleDateString("ja-JP", {
                    timeZone: "Asia/Tokyo",
                    year: "numeric",
                    month: "numeric",
                    day: "numeric",
                  })}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
