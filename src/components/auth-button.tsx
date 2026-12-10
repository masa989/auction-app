import Link from "next/link";
import { logout } from "@/app/login/actions";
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
          <Link href="/login">ログイン</Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
        >
          <Link href="/login?mode=signup">新規登録</Link>
        </Button>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex items-center gap-1">
      <span className="hidden max-w-32 truncate text-sm sm:inline">
        {profile?.display_name ?? "ユーザー"}さん
      </span>
      <form action={logout}>
        <Button type="submit" variant="ghost" size="sm">
          ログアウト
        </Button>
      </form>
    </div>
  );
}
