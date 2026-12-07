"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

// 外部サイトへのリダイレクトを防ぐため、サイト内パスだけを許可する
function safeNext(value: string) {
  return value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

function loginUrl(params: Record<string, string>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && !(key === "next" && value === "/")) search.set(key, value);
  }
  const query = search.toString();
  return query ? `/login?${query}` : "/login";
}

export async function login(formData: FormData) {
  const email = getString(formData, "email");
  const password = String(formData.get("password") ?? "");
  const next = safeNext(getString(formData, "next"));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(
      loginUrl({
        error: "メールアドレスまたはパスワードが正しくありません",
        next,
      }),
    );
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signup(formData: FormData) {
  const displayName = getString(formData, "display_name");
  const email = getString(formData, "email");
  const password = String(formData.get("password") ?? "");
  const next = safeNext(getString(formData, "next"));

  const fail = (error: string) =>
    redirect(loginUrl({ mode: "signup", error, next }));

  if (displayName.length < 1 || displayName.length > 30) {
    fail("ユーザー名は1〜30文字で入力してください");
  }
  if (password.length < 8) {
    fail("パスワードは8文字以上で入力してください");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });

  if (error) {
    fail(
      error.message.toLowerCase().includes("already")
        ? "このメールアドレスは登録済みです"
        : "登録に失敗しました。入力内容を確認してください",
    );
  }

  // メール確認が有効な場合はセッションが作られない
  if (!data?.session) {
    redirect(
      loginUrl({
        message: "確認メールを送信しました。メール内のリンクを開いてからログインしてください",
        next,
      }),
    );
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
