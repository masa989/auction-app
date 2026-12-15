"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AppendResult = { ok: true } | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_APPEND = 1000;
const MAX_DESCRIPTION = 5000;

// 説明文に追記する。これまでの説明文は変更できない(データベース側でも制限している)
export async function appendDescription(
  itemId: string,
  text: string,
): Promise<AppendResult> {
  if (!UUID_PATTERN.test(itemId)) {
    return { ok: false, error: "商品が見つかりません" };
  }

  const addition = text.trim();
  if (addition.length < 1) {
    return { ok: false, error: "追記する内容を入力してください" };
  }
  if (addition.length > MAX_APPEND) {
    return { ok: false, error: `追記は${MAX_APPEND}文字以内で入力してください` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "ログインが必要です" };

  const { data: item } = await supabase
    .from("items")
    .select("id, description")
    .eq("id", itemId)
    .eq("seller_id", user.id)
    .maybeSingle();

  if (!item) return { ok: false, error: "商品が見つかりません" };

  const stamp = new Date().toLocaleDateString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const separator = item.description ? "\n\n" : "";
  const next = `${item.description}${separator}【追記 ${stamp}】\n${addition}`;

  if (next.length > MAX_DESCRIPTION) {
    return {
      ok: false,
      error: `説明文が長すぎます(全体で${MAX_DESCRIPTION}文字まで)`,
    };
  }

  // 読み込んだ時点の説明文のままのときだけ更新する(同時に別の更新があった場合は失敗させる)。
  // 更新できるのは「自分の商品・入札前・開催中」だけ(RLSで制限されている)
  const { data, error } = await supabase
    .from("items")
    .update({ description: next })
    .eq("id", itemId)
    .eq("description", item.description)
    .select("id");

  if (error || !data?.length) {
    return {
      ok: false,
      error: "追記できませんでした。終了した商品には追記できません",
    };
  }

  revalidatePath(`/items/${itemId}`);
  revalidatePath("/mypage");
  return { ok: true };
}
