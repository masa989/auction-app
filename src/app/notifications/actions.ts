"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 1件のお知らせを既読にする(自分のぶんだけが対象。RLSで制限されている)
export async function markRead(notificationId: string) {
  if (!UUID_PATTERN.test(notificationId)) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .is("read_at", null);

  // ヘッダーの未読件数にも反映する
  revalidatePath("/", "layout");
}

// 未読のお知らせを、すべて既読にする
export async function markAllRead() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);

  revalidatePath("/", "layout");
}

// 「運営からのお知らせ」の一覧を開いたことを記録する(未読の件数が減る)
export async function markAnnouncementsSeen() {
  const supabase = await createClient();
  await supabase.rpc("mark_announcements_seen");
}
