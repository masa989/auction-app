import Link from "next/link";
import { Bell, LogIn, LogOut, UserPlus, UserRound } from "lucide-react";
import { logout } from "@/app/login/actions";
import { countUnreadAnnouncements, getAnnouncementSeenAt } from "@/lib/announcement-unread";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// ヘッダー用: ログイン状態に応じて表示を切り替える
export async function AuthButton() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">
            <LogIn />
            ログイン
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
        >
          <Link href="/login?mode=signup">
            <UserPlus />
            新規登録
          </Link>
        </Button>
      </div>
    );
  }

  const [{ data: profile }, { count }] = await Promise.all([
    supabase.from("profiles").select("display_name, created_at").eq("id", user.id).single(),
    // 未読のお知らせの件数(自分のぶんだけが数えられる)
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
  ]);

  // 未読の「運営からのお知らせ」の件数(microCMS の一覧は、キャッシュされる)
  const seenAt = await getAnnouncementSeenAt(profile?.created_at ?? null);
  const announcementCount = await countUnreadAnnouncements(seenAt);
  const unread = (count ?? 0) + announcementCount;

  return (
    <div className="flex items-center gap-1">
      <Link
        href="/notifications"
        aria-label={unread > 0 ? `お知らせ(未読${unread}件)` : "お知らせ"}
        className="relative rounded-md p-2 hover:bg-muted"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-0 top-0 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
      <Link
        href="/mypage"
        className="hidden max-w-36 items-center gap-1.5 truncate rounded-md px-2 py-1.5 text-sm hover:bg-muted sm:flex"
      >
        <UserRound className="size-4 shrink-0" />
        <span className="truncate">{profile?.display_name ?? "ユーザー"}さん</span>
      </Link>
      <form action={logout}>
        <Button type="submit" variant="ghost" size="sm">
          <LogOut />
          <span className="hidden sm:inline">ログアウト</span>
          <span className="sr-only sm:hidden">ログアウト</span>
        </Button>
      </form>
    </div>
  );
}
