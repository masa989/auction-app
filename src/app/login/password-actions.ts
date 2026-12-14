"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// 再設定用のメールを送る。
// 登録されているかどうかが外から分からないよう、結果は常に同じ表示にする
export async function requestPasswordReset(formData: FormData) {
  const value = formData.get("email");
  const email = typeof value === "string" ? value.trim() : "";

  if (!email) {
    redirect(
      `/login/forgot?error=${encodeURIComponent("メールアドレスを入力してください")}`,
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error && (error.code === "over_email_send_rate_limit" || error.status === 429)) {
    redirect(
      `/login/forgot?error=${encodeURIComponent("メールの送信回数が上限に達しました。しばらく時間をおいてから、もう一度お試しください")}`,
    );
  }

  redirect("/login/forgot?sent=1");
}

// メールのリンクから入った人(再設定用のログイン状態)の、パスワードを変更する
export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const back = (message: string) =>
    redirect(`/login/reset?error=${encodeURIComponent(message)}`);

  if (password.length < 8) back("パスワードは8文字以上で入力してください");
  if (password !== confirm) back("確認用のパスワードが一致しません");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      `/login/forgot?error=${encodeURIComponent("再設定の有効期限が切れました。もう一度メールを送信してください")}`,
    );
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    if (error.code === "same_password") {
      back("現在のパスワードとは別のパスワードを入力してください");
    }
    if (error.code === "weak_password") {
      back("このパスワードは推測されやすいため使えません。別のパスワードにしてください");
    }
    back("パスワードを変更できませんでした。もう一度お試しください");
  }

  revalidatePath("/", "layout");
  redirect("/login/reset?done=1");
}
