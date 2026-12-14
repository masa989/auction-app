"use server";

import type { EmailOtpType } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES: EmailOtpType[] = [
  "signup",
  "email",
  "recovery",
  "invite",
  "magiclink",
  "email_change",
];

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

// 外部サイトへ飛ばされないよう、サイト内のパスだけを許可する
function safeNext(value: string) {
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : "/";
}

// ボタンが押されたときに、はじめてメールのリンクを確認(検証)する
export async function verifyEmailLink(formData: FormData) {
  const tokenHash = getString(formData, "token_hash");
  const rawType = getString(formData, "type");
  const next = safeNext(getString(formData, "next"));

  const type = ALLOWED_TYPES.find((t) => t === rawType);
  const isRecovery = type === "recovery";

  const failure = (message: string) =>
    redirect(
      `${isRecovery ? "/login/forgot" : "/login"}?error=${encodeURIComponent(message)}`,
    );

  if (!tokenHash || !type) {
    failure("リンクが正しくありません。もう一度お試しください");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    type: type!,
    token_hash: tokenHash,
  });

  if (error) {
    failure(
      isRecovery
        ? "再設定のリンクが無効か、有効期限が切れています。もう一度メールを送信してください"
        : "確認リンクが無効か、有効期限が切れています。もう一度登録してください",
    );
  }

  revalidatePath("/", "layout");
  redirect(next);
}
