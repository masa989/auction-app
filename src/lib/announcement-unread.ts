import { getAnnouncements } from "@/lib/microcms";
import { createClient } from "@/lib/supabase/server";

// 「お知らせを、どこまで見たか」の日時。記録がなければ、登録した日時
export async function getAnnouncementSeenAt(registeredAt: string | null) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("announcement_seen")
    .select("seen_at")
    .maybeSingle();

  return data?.seen_at ?? registeredAt;
}

// seenAt より新しく公開されたお知らせの件数(microCMS からの取得は、キャッシュされる)
export async function countUnreadAnnouncements(seenAt: string | null) {
  if (!seenAt) return 0;

  try {
    const since = new Date(seenAt);
    const list = await getAnnouncements();
    return list.filter(
      (item) => item.publishedAt && new Date(item.publishedAt) > since,
    ).length;
  } catch {
    // microCMS に接続できないときは、未読なしとして扱う
    return 0;
  }
}
