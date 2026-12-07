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
      <Button asChild variant="outline" size="sm">
        <Link href="/login">ログイン</Link>
      </Button>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm">{profile?.display_name ?? "ユーザー"}さん</span>
      <form action={logout}>
        <Button type="submit" variant="outline" size="sm">
          ログアウト
        </Button>
      </form>
    </div>
  );
}
